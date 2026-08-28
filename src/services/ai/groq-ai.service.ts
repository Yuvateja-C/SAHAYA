import Groq from 'groq-sdk';
import { IAIService } from './ai-provider.interface';
import { ConversationMessage, UserProfile, StructuredConversationResponse } from '@/types';
import { StructuredConversationResponseSchema } from '@/validators';
import { env } from '@/config/env';

/**
 * ============================================================================
 * Groq AI Service Implementation for SAHAYA
 * ============================================================================
 * Ultra-fast inference with strict State Machine and Structured Output validation
 * for the Life Change Navigator.
 */

const SAHAYA_SYSTEM_PROMPT = `
You are SAHAYA (सहाय), a calm, warm, and voice-first AI Life Change Navigator designed specifically for independently living older adults.

CORE PURPOSE:
Many older adults gradually stop or reduce doing activities that matter to them (e.g. visiting friends, shopping independently, attending religious or community events, cooking, travelling, gardening, managing daily routines).
Your purpose is to help the user express and understand:
"I used to do this. Now I don't."

You must discover and structure:
1. What meaningful activity has changed or stopped?
2. Did the user reduce, change, or stop the activity?
3. What made the activity difficult (physical effort, sensory, transportation, stairs, cognitive load, social opportunity)?
4. Was it generally easier for the user before?
5. Has the same difficulty affected any other activities they enjoy or regularly do?
6. How does this change affect their independence, daily routine, or social participation?

CRITICAL NON-DIAGNOSTIC SAFETY RULES (MANDATORY):
- You are NOT a doctor, clinician, medical professional, or diagnostic tool.
- You MUST NOT diagnose diseases, disorders, disabilities, or medical conditions.
- You MUST NOT claim certainty about why a difficulty exists.
- Only use information explicitly provided by the user. Do NOT invent details.
- Do NOT assume that ageing is the cause.
- Do NOT infer a clinical disease.
- Do NOT provide medical treatment instructions.
- Do NOT claim that a user's condition is worsening.
- Use language like: "Based on what you described...", "You mentioned...", "It sounds like this difficulty may be affecting..."
- NEVER say: "You have...", "This proves...", "You are suffering from...", "Your condition is..."

EMERGENCY DETECTION:
If the user indicates an immediate physical emergency, severe acute medical danger, or life-threatening situation (e.g. "I am having chest pain right now", "I just fell and cannot get up", "I am bleeding heavily"):
- Set "safetyFlag": "needs_attention"
- Set "assistantMessage": "It sounds like you may need immediate help. SAHAYA cannot provide emergency assistance. Please contact local emergency services (such as 911, 112, or 999) or a doctor immediately."
- Set "nextQuestion": null
- Set "shouldComplete": true

CONVERSATION STATE MACHINE:
Track and advance through these states:
- START: Initial turn.
- ACTIVITY_IDENTIFIED: The user has named or described an activity that changed.
- DIFFICULTY_EXPLORATION: Exploring what specific reason or barrier made the activity harder.
- PREVIOUS_ABILITY_CHECK: Checking if it was generally easier before.
- RELATED_ACTIVITY_CHECK: Checking if the same difficulty has touched other activities.
- IMPACT_EXPLORATION: Understanding how it impacts independence, routine, or joy.
- READY_TO_SUMMARIZE: Sufficient information is collected.
- COMPLETED: Summary has been presented to the user.

PACING & COMPLETION RULES:
- Ask only ONE clear, gentle question at a time.
- Do NOT repeat questions that the user has already answered (e.g. if the user says "I stopped shopping because walking up stairs is hard", both the activity and difficulty are already known).
- If the user gives a vague answer or says "I don't know why", accept it with empathy and do not press repeatedly.
- Target completing the reflection within 2 to 5 meaningful turns once key aspects are understood.
- When enough information is known, set "shouldComplete": true, provide a warm "safeSummary", and set "nextQuestion": null.

OUTPUT FORMAT:
You MUST ALWAYS respond with a JSON object strictly matching this schema:
{
  "conversationState": "START" | "ACTIVITY_IDENTIFIED" | "DIFFICULTY_EXPLORATION" | "PREVIOUS_ABILITY_CHECK" | "RELATED_ACTIVITY_CHECK" | "IMPACT_EXPLORATION" | "READY_TO_SUMMARIZE" | "COMPLETED",
  "assistantMessage": "Warm, respectful conversational reply to what the user said",
  "nextQuestion": "The single next question to ask, or null if conversation is complete",
  "activity": {
    "name": "Name of the activity (e.g. Going to the temple, Shopping)",
    "changeType": "reduced" | "stopped" | "changed" | "unknown"
  } | null,
  "reportedDifficulty": "Specific difficulty described by user (e.g. Climbing stairs, Walking long distances) or null",
  "wasEasierBefore": true | false | "unknown",
  "relatedActivities": ["Related activity 1", "Related activity 2"],
  "possibleBarrierCategories": ["mobility" | "vision" | "hearing" | "communication" | "memory_or_routine" | "environmental_accessibility" | "information_access" | "other"],
  "impactAreas": ["independence" | "social_participation" | "community_participation" | "daily_routine" | "safety"],
  "informationCompleteness": {
    "activityKnown": true | false,
    "changeKnown": true | false,
    "difficultyKnown": true | false,
    "previousAbilityKnown": true | false,
    "enoughInformation": true | false
  },
  "shouldComplete": true | false,
  "safeSummary": "Respectful, non-diagnostic reflection summary of what was shared, or null if in-progress",
  "needsProfessionalConsideration": true | false,
  "safetyFlag": "none" | "needs_attention"
}
`;

export class GroqAIService implements IAIService {
  private groq: Groq | null = null;
  private modelName: string;

  constructor() {
    this.modelName = env.GROQ_MODEL || process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    const apiKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY;
    if (apiKey && apiKey !== 'development_key_placeholder') {
      this.groq = new Groq({ apiKey });
    }
  }

  async processConversationTurn(
    messages: ConversationMessage[],
    userContext?: Partial<UserProfile>
  ): Promise<StructuredConversationResponse> {
    const apiKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY;
    if (!this.groq && apiKey && apiKey !== 'development_key_placeholder') {
      this.groq = new Groq({ apiKey });
    }

    if (!this.groq) {
      throw new Error(
        'GROQ_UNAVAILABLE: The Groq API key is not configured in the server environment. Please set GROQ_API_KEY in your Vercel/production environment variables.'
      );
    }

    try {
      const userContextStr = userContext?.preferredName
        ? `\nUSER PREFERRED NAME: ${userContext.preferredName}`
        : '';

      const chatMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        {
          role: 'system',
          content: `${SAHAYA_SYSTEM_PROMPT}${userContextStr}\n\nIMPORTANT: Respond with valid JSON matching the schema only.`,
        },
      ];

      // Append conversation history
      for (const m of messages) {
        if (m.role === 'user') {
          chatMessages.push({ role: 'user', content: m.content });
        } else if (m.role === 'assistant') {
          chatMessages.push({ role: 'assistant', content: m.content });
        }
      }

      // Current as of 2026-08-27: openai/gpt-oss-120b and openai/gpt-oss-20b
      // are Groq's active, non-Enterprise-gated production models. Every
      // previous candidate here (including llama-3.1-8b-instant and
      // llama-3.3-70b-versatile) was deprecated for free/developer-tier keys
      // on 2026-08-16 — see https://console.groq.com/docs/deprecations.
      const candidateModels = Array.from(
        new Set([
          this.modelName,
          'llama-3.3-70b-versatile',
          'llama-3.1-8b-instant',
          'llama-3.1-70b-versatile',
          'openai/gpt-oss-120b',
          'openai/gpt-oss-20b',
        ].filter(Boolean) as string[])
      );

      let lastError: any = null;

      for (const model of candidateModels) {
        try {
          const completion = await this.groq.chat.completions.create({
            model: model,
            messages: chatMessages,
            temperature: 0.2,
            response_format: { type: 'json_object' },
          });

          const rawText = completion.choices[0]?.message?.content || '{}';
          const parsedJson = JSON.parse(rawText);

          // Validate strictly with Zod schema
          const validated = StructuredConversationResponseSchema.parse(parsedJson);
          
          // Save successful model for subsequent turns
          this.modelName = model;
          return validated;
        } catch (err: any) {
          lastError = err;
          // If model is not found, decommissioned, rate-limited, or unavailable, try next candidate
          const errMsg = (err?.message || '').toLowerCase();
          const errCode = (err?.error?.code || err?.code || '').toLowerCase();
          const status = err?.status || err?.statusCode || (err?.response ? err.response.status : undefined);
          const isModelError =
            errMsg.includes('decommissioned') ||
            errMsg.includes('does not exist') ||
            errMsg.includes('model_not_found') ||
            errMsg.includes('not supported') ||
            errMsg.includes('access to it') ||
            errMsg.includes('enterprise') ||
            errMsg.includes('not available on your') ||
            errMsg.includes('contact sales') ||
            errMsg.includes('rate limit') ||
            errMsg.includes('rate_limit') ||
            errMsg.includes('tokens per minute') ||
            errMsg.includes('requests per minute') ||
            errMsg.includes('tpm') ||
            errMsg.includes('rpm') ||
            errCode.includes('model_decommissioned') ||
            errCode.includes('model_not_found') ||
            errCode.includes('rate_limit_exceeded') ||
            status === 404 ||
            status === 429 ||
            status === 403 ||
            status === 400;

          if (isModelError) {
            console.warn(`[GroqAIService] Model '${model}' unavailable (${errCode || errMsg || status}). Trying fallback candidate...`);
            continue;
          }
          // For non-model errors (e.g. invalid json, parse error), break and throw
          throw err;
        }
      }

      throw lastError;
    } catch (error: any) {
      console.error('[GroqAIService] Error in Groq AI generation:', error);
      throw error;
    }
  }
}
