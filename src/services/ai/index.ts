import { IAIService } from './ai-provider.interface';
import { GroqAIService } from './groq-ai.service';

/**
 * ============================================================================
 * AI Service Factory & Singleton Resolver
 * ============================================================================
 * Exclusively uses Groq API (see groq-ai.service.ts for the active model).
 */

let aiServiceInstance: IAIService | null = null;

export function getAIService(): IAIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new GroqAIService();
  }
  return aiServiceInstance;
}

export * from './ai-provider.interface';
export * from './groq-ai.service';

