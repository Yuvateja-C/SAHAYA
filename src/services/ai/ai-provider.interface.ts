import { ConversationMessage, UserProfile, StructuredConversationResponse } from '@/types';

/**
 * ============================================================================
 * AI Provider Interface (Pluggable AI Service Abstraction)
 * ============================================================================
 * Allows swapping Gemini with alternative providers without modifying domain consumers.
 */
export interface IAIService {
  /**
   * Processes a turn of conversation, evaluating the conversation state machine,
   * checking safety boundaries, and returning a strictly validated structured output.
   */
  processConversationTurn(
    messages: ConversationMessage[],
    userContext?: Partial<UserProfile>
  ): Promise<StructuredConversationResponse>;
}
