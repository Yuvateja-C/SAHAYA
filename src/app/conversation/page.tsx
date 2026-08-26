'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Compass,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  LogOut,
  ArrowRight,
  HeartHandshake,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingState } from '@/components/ui/EmptyState';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import {
  ConversationMessage,
  ConversationSession,
  ConversationState,
  LifeChangeSignal,
  StructuredConversationResponse,
} from '@/types';

function ConversationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialText = searchParams?.get('initial') || '';
  const initialMode = searchParams?.get('mode') || 'both';

  const { user, profile } = useAuth();

  // Session State
  const [sessionId, setSessionId] = useState<string>(() => `sess-${Date.now()}`);
  const [conversationState, setConversationState] = useState<ConversationState>('START');
  const [turnCount, setTurnCount] = useState(0);

  // Messages
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: 'msg-welcome',
      sessionId: 'initial',
      role: 'assistant',
      content:
        "Hello! I am SAHAYA. Whenever you are ready, please tell me about an activity you used to do that has felt harder lately or that you don't do anymore.",
      timestamp: new Date().toISOString(),
      safetyFlag: 'none',
    },
  ]);

  // Input & Processing
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeakingAloud, setIsSpeakingAloud] = useState(false);
  const [voicePlaybackEnabled, setVoicePlaybackEnabled] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Completed Signal
  const [completedSignal, setCompletedSignal] = useState<LifeChangeSignal | null>(null);
  const [safetyInterruption, setSafetyInterruption] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, completedSignal, safetyInterruption]);

  // Speech Recognition hook
  const { isListening, transcript, isSupported, startListening, stopListening, resetTranscript } =
    useVoiceInput({
      onResult: (finalText) => {
        if (finalText.trim()) {
          setInputText((prev) => (prev ? `${prev} ${finalText.trim()}` : finalText.trim()));
          resetTranscript();
        }
      },
    });

  // Speech Synthesis (Text-to-speech) read aloud
  const speakAssistantText = (text: string) => {
    if (!voicePlaybackEnabled) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9; // Calm, unhurried pacing for older adults
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeakingAloud(true);
      utterance.onend = () => setIsSpeakingAloud(false);
      utterance.onerror = () => setIsSpeakingAloud(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Initialize session in database
  useEffect(() => {
    async function initSession() {
      if (user) {
        try {
          await apiClient.initSession(sessionId);
        } catch (e) {
          console.warn('[ConversationPage] Could not initialize session:', e);
        }
      }
    }

    initSession();
  }, [user, sessionId]);

  // Initial starter prompt execution
  useEffect(() => {
    if (initialText && messages.length === 1 && !isLoading) {
      handleSendMessage(initialText, 'text');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText]);

  // Auto start listening if mode=voice
  useEffect(() => {
    if (initialMode === 'voice' && isSupported && !isListening && messages.length === 1) {
      startListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, isSupported]);

  const handleSendMessage = async (textToSend: string, method: 'voice' | 'text' = 'text') => {
    if (!textToSend.trim() || isLoading) return;

    if (isListening) stopListening();

    setErrorMessage(null);
    setIsLoading(true);

    const nowIso = new Date().toISOString();
    const userMsg: ConversationMessage = {
      id: `msg-user-${Date.now()}`,
      sessionId,
      role: 'user',
      content: textToSend.trim(),
      inputMethod: method,
      timestamp: nowIso,
      safetyFlag: 'none',
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputText('');

    // Persist user message to database
    if (user) {
      apiClient.saveMessage(sessionId, userMsg).catch((e) =>
        console.warn('Message persist warning:', e)
      );
    }

    try {
      const response = await fetch('/api/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          messages: updatedHistory,
          userContext: {
            preferredName: profile?.preferredName || user?.displayName || undefined,
            communicationPreference: profile?.communicationPreference || 'both',
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error?.message ||
            'SAHAYA is unable to analyze this conversation right now. Your message has not been turned into an insight yet. Please try again.'
        );
      }

      const aiResponse: StructuredConversationResponse = data.data;

      // Check emergency interruption
      if (aiResponse.safetyFlag === 'needs_attention') {
        setSafetyInterruption(aiResponse.assistantMessage);
      }

      const assistantMsg: ConversationMessage = {
        id: `msg-ai-${Date.now()}`,
        sessionId,
        role: 'assistant',
        content: aiResponse.assistantMessage,
        timestamp: new Date().toISOString(),
        safetyFlag: aiResponse.safetyFlag,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setConversationState(aiResponse.conversationState);
      setTurnCount((prev) => prev + 1);

      // Read aloud assistant reply
      speakAssistantText(aiResponse.assistantMessage);

      // Persist assistant message to database
      if (user) {
        apiClient.saveMessage(sessionId, assistantMsg).catch((e) =>
          console.warn('AI message persist warning:', e)
        );
      }

      // Check for Conversation Completion
      if (aiResponse.shouldComplete && aiResponse.activity) {
        const signal: LifeChangeSignal = {
          id: `signal-${Date.now()}`,
          userId: user?.uid || 'anonymous',
          sourceSessionId: sessionId,
          activity: aiResponse.activity,
          reportedDifficulty: aiResponse.reportedDifficulty,
          wasEasierBefore: aiResponse.wasEasierBefore,
          relatedActivities: aiResponse.relatedActivities || [],
          possibleBarrierCategories: aiResponse.possibleBarrierCategories || [],
          impactAreas: aiResponse.impactAreas || [],
          safeSummary: aiResponse.safeSummary,
          needsProfessionalConsideration: aiResponse.needsProfessionalConsideration,
          safetyFlag: aiResponse.safetyFlag,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setCompletedSignal(signal);

        // Atomically complete session and persist LifeChangeSignal to database
        if (user) {
          const sessionUpdate: Partial<ConversationSession> = {
            status: 'completed',
            conversationState: 'COMPLETED',
            activityFocus: aiResponse.activity.name,
            safeSummary: aiResponse.safeSummary,
            turnsCount: turnCount + 1,
          };

          await apiClient.completeSessionAndSaveSignal(sessionId, sessionUpdate, signal);
        }
      }
    } catch (err: any) {
      console.error('[ConversationPage] Turn error:', err);
      setErrorMessage(
        err.message ||
          'SAHAYA is unable to analyze this conversation right now. Your message has not been turned into an insight yet. Please try again.'
      );
      // Restore user text in the input box for retry
      setInputText(textToSend);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndConversation = () => {
    if (window.confirm('Do you want to end this conversation and return to your daily space?')) {
      router.push('/today');
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 py-2">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center shadow-sm">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
              Reflecting with SAHAYA
            </h1>
            <p className="text-xs text-stone-500">
              {conversationState === 'COMPLETED'
                ? 'Reflection Complete'
                : `Active Reflection • Turn ${turnCount + 1}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* TTS Audio Toggle */}
          <button
            type="button"
            onClick={() => setVoicePlaybackEnabled(!voicePlaybackEnabled)}
            className={`p-2.5 rounded-xl border ${
              voicePlaybackEnabled
                ? 'bg-sahaya-100 border-sahaya-300 text-sahaya-800'
                : 'bg-stone-100 border-stone-300 text-stone-500'
            }`}
            title={voicePlaybackEnabled ? 'Voice read-aloud active' : 'Voice read-aloud muted'}
          >
            {voicePlaybackEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          <Button
            variant="ghost"
            size="default"
            onClick={handleEndConversation}
            className="text-stone-600 hover:text-stone-900"
          >
            End
          </Button>
        </div>
      </div>

      {/* Safety Alert (Emergency Interruption) */}
      {safetyInterruption && (
        <div
          role="alert"
          className="p-6 rounded-3xl bg-red-50 border-2 border-red-400 text-red-950 flex flex-col gap-3 shadow-md"
        >
          <div className="flex items-center gap-3 text-red-800 font-bold text-lg">
            <AlertCircle className="w-7 h-7 flex-shrink-0" />
            <span>Important Safety Notice</span>
          </div>
          <p className="text-base text-red-900 leading-relaxed font-medium">
            {safetyInterruption}
          </p>
          <div className="p-4 rounded-2xl bg-white border border-red-300 text-sm text-stone-800 space-y-1">
            <p><strong>Emergency Contacts:</strong></p>
            <p>• Emergency Services: Dial <strong>911</strong> (US/Canada), <strong>112</strong> (Europe/India), or <strong>999</strong> (UK)</p>
            <p>• If you feel unsafe or have severe pain, please seek immediate clinical care.</p>
          </div>
        </div>
      )}

      {/* Error Message Box */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3 shadow-sm"
        >
          <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-base font-medium leading-relaxed">{errorMessage}</div>
            <button
              type="button"
              onClick={() => handleSendMessage(inputText, 'text')}
              className="mt-2 text-sm font-bold text-amber-900 underline hover:text-amber-950 flex items-center gap-1"
            >
              <RefreshCw className="w-4 h-4" /> Try sending again
            </button>
          </div>
        </div>
      )}

      {/* Conversation Thread */}
      <div className="flex flex-col gap-4 min-h-[340px] sm:min-h-[380px] max-h-[60vh] sm:max-h-[560px] overflow-y-auto pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] sm:max-w-[80%] p-4 sm:p-5 rounded-2xl sm:rounded-3xl text-base sm:text-lg leading-relaxed shadow-sm break-words ${
                msg.role === 'user'
                  ? 'bg-sahaya-700 text-white rounded-br-none'
                  : 'bg-white border-2 border-warmth-200 text-stone-900 rounded-bl-none'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
            <span className="text-xs text-stone-400 mt-1 px-2 font-medium">
              {msg.role === 'user' ? 'You' : 'SAHAYA'}
            </span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="p-4 rounded-2xl sm:rounded-3xl bg-white border-2 border-warmth-200 text-stone-600 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-sahaya-600 animate-spin flex-shrink-0" />
              <span className="text-sm sm:text-base font-medium">SAHAYA is reflecting on what you shared...</span>
            </div>
          </div>
        )}

        {/* Completed Signal Result Card */}
        {completedSignal && (
          <Card
            variant="highlight"
            className="border-2 border-sahaya-400 p-5 sm:p-8 mt-4 flex flex-col gap-5 shadow-md"
          >
            <div className="flex items-center gap-3 text-sahaya-900">
              <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 text-sahaya-700 flex-shrink-0" />
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold">Life Change Reflection Mapped</h3>
                <p className="text-xs sm:text-sm text-stone-600">
                  This reflection has been securely saved to your personal Life Change Map.
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-sahaya-200 space-y-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Activity
                </span>
                <div className="text-lg sm:text-xl font-bold text-stone-900">
                  {completedSignal.activity.name}
                  <span className="ml-2 text-xs sm:text-sm font-semibold text-warmth-800 bg-warmth-100 px-2.5 py-0.5 rounded-full">
                    {completedSignal.activity.changeType}
                  </span>
                </div>
              </div>

              {completedSignal.reportedDifficulty && (
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Difficulty Expressed
                  </span>
                  <div className="text-sm sm:text-base text-stone-800 font-medium break-words">
                    {completedSignal.reportedDifficulty}
                  </div>
                </div>
              )}

              {completedSignal.safeSummary && (
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Summary Reflection
                  </span>
                  <p className="text-sm sm:text-base text-stone-700 italic break-words">
                    &ldquo;{completedSignal.safeSummary}&rdquo;
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Link href={`/insights?signal=${completedSignal.id}`} className="w-full sm:w-auto">
                <Button
                  variant="primary"
                  size="large"
                  className="w-full"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                >
                  View in Life Change Map
                </Button>
              </Link>
              <Link href="/today" className="w-full sm:w-auto">
                <Button variant="outline" size="large" className="w-full">
                  Return to Today
                </Button>
              </Link>
            </div>
          </Card>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Controls (Voice & Text) */}
      {!completedSignal && !safetyInterruption && (
        <div className="flex flex-col gap-3 pt-2 border-t border-stone-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText, 'text');
            }}
            className="flex items-center gap-2 sm:gap-3"
          >
            {/* Voice Input Button */}
            {isSupported && (
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`p-3 sm:p-4 rounded-2xl flex items-center justify-center transition-all shadow-sm flex-shrink-0 min-h-[48px] min-w-[48px] ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse ring-4 ring-red-200'
                    : 'bg-sahaya-700 hover:bg-sahaya-800 text-white'
                }`}
                title={isListening ? 'Stop listening' : 'Start speaking'}
                aria-label={isListening ? 'Stop microphone' : 'Start speaking with microphone'}
              >
                {isListening ? <MicOff className="w-6 h-6 sm:w-7 sm:h-7" /> : <Mic className="w-6 h-6 sm:w-7 sm:h-7" />}
              </button>
            )}

            {/* Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening to your voice...'
                  : 'Type or speak...'
              }
              disabled={isLoading}
              className="flex-1 min-w-0 px-3.5 sm:px-5 py-3 sm:py-4 text-base sm:text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium disabled:opacity-50 min-h-[48px]"
            />

            {/* Send Button */}
            <Button
              type="submit"
              variant="primary"
              size="large"
              disabled={!inputText.trim() || isLoading}
              isLoading={isLoading}
              className="px-4 sm:px-6 py-3 sm:py-4 rounded-2xl shadow-sm flex-shrink-0 min-h-[48px]"
              aria-label="Send message"
            >
              <Send className="w-5 h-5 sm:w-6 sm:h-6" />
            </Button>
          </form>

          {isListening && (
            <p className="text-center text-sm font-semibold text-sahaya-800 animate-pulse">
              🎙️ SAHAYA is listening... speak naturally and at your own pace.
            </p>
          )}
        </div>
      )}

      {/* Safety Notice Footer */}
      <div className="p-3 rounded-2xl bg-warmth-100/60 border border-warmth-200/80 text-xs text-stone-600 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-sahaya-700 flex-shrink-0" />
        <span>
          SAHAYA supports reflection on everyday activities and does not diagnose medical conditions.
        </span>
      </div>
    </div>
  );
}

export default function ConversationPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<LoadingState message="Loading conversation room..." />}>
        <ConversationContent />
      </Suspense>
    </AuthGuard>
  );
}
