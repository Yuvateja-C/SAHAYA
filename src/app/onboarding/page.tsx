'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AuthGuard } from '@/components/auth/AuthGuard';
import {
  Sparkles,
  Volume2,
  Heart,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Compass,
} from 'lucide-react';
import {
  UserProfile,
  ValuedActivity,
  ConsentRecord,
  CommunicationPreference,
  ActivityImportance,
  ActivityRegularity,
  ActivityEase,
} from '@/types';

const SUGGESTED_ACTIVITIES = [
  { name: 'Visiting friends or family', category: 'Social Connection' },
  { name: 'Shopping independently', category: 'Daily Routine' },
  { name: 'Preparing meals & cooking', category: 'Home Routine' },
  { name: 'Travelling locally & transit', category: 'Mobility' },
  { name: 'Going for daily walks', category: 'Physical Routine' },
  { name: 'Community gatherings & clubs', category: 'Community' },
  { name: 'Religious or spiritual activities', category: 'Community' },
  { name: 'Reading & learning', category: 'Hobbies' },
  { name: 'Gardening & creative hobbies', category: 'Hobbies' },
  { name: 'Managing household routines', category: 'Daily Routine' },
];

function OnboardingContent() {
  const router = useRouter();
  const { user, userDoc, refreshUserData } = useAuth();

  const [step, setStep] = useState(1);

  // Form State
  const [preferredName, setPreferredName] = useState('');
  const [commPreference, setCommPreference] = useState<CommunicationPreference>('both');
  const [largeTextEnabled, setLargeTextEnabled] = useState(true);

  // Selected & Custom Activities
  const [selectedActivities, setSelectedActivities] = useState<
    Array<{
      id: string;
      name: string;
      category: string;
      isCustom: boolean;
      importance: ActivityImportance;
      currentlyRegular: ActivityRegularity;
      currentlyEasy: ActivityEase;
    }>
  >([]);

  const [customActivityName, setCustomActivityName] = useState('');

  // Consent
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Submission & Error state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Prepopulate name from user profile / auth
  useEffect(() => {
    if (user?.displayName && !preferredName) {
      setPreferredName(user.displayName);
    }
  }, [user, preferredName]);

  const handleToggleSuggestedActivity = (item: { name: string; category: string }) => {
    const exists = selectedActivities.find((a) => a.name.toLowerCase() === item.name.toLowerCase());
    if (exists) {
      setSelectedActivities((prev) => prev.filter((a) => a.name.toLowerCase() !== item.name.toLowerCase()));
    } else {
      setSelectedActivities((prev) => [
        ...prev,
        {
          id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          name: item.name,
          category: item.category,
          isCustom: false,
          importance: 'very_important',
          currentlyRegular: 'yes',
          currentlyEasy: 'yes',
        },
      ]);
    }
  };

  const handleAddCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customActivityName.trim()) return;

    setSelectedActivities((prev) => [
      ...prev,
      {
        id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: customActivityName.trim(),
        category: 'Custom Routine',
        isCustom: true,
        importance: 'very_important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
      },
    ]);
    setCustomActivityName('');
  };

  const handleRemoveActivity = (id: string) => {
    setSelectedActivities((prev) => prev.filter((a) => a.id !== id));
  };

  const handleUpdateBaseline = (
    id: string,
    field: 'currentlyRegular' | 'currentlyEasy' | 'importance',
    value: any
  ) => {
    setSelectedActivities((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  const handleFinalSubmit = async () => {
    if (!user) {
      setErrorMessage('You must be signed in to save your starting baseline.');
      return;
    }

    if (!consentAccepted) {
      setErrorMessage('Please accept the consent agreement to complete onboarding.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const nowIso = new Date().toISOString();

    const profileData: UserProfile = {
      preferredName: preferredName.trim() || user.displayName || 'Friend',
      communicationPreference: commPreference,
      largeTextEnabled,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const consentData: ConsentRecord = {
      id: 'consent_initial',
      consentType: 'data_processing_and_ai_analysis',
      accepted: true,
      policyVersion: '1.0',
      acceptedAt: nowIso,
    };

    const activitiesData: ValuedActivity[] = selectedActivities.map((a) => ({
      ...a,
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    try {
      await apiClient.completeOnboarding(
        profileData,
        activitiesData,
        consentData
      );

      await refreshUserData();
      setStep(6); // Go to Completion Step
    } catch (err: any) {
      console.error('[Onboarding] Error saving to database:', err);
      setErrorMessage(
        'We could not save your information to the database. Please check your network connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-8 py-4">
      {/* Progress Indicator */}
      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-stone-500 pb-2 border-b border-stone-200">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-sahaya-700" />
          <span>Setting Up Your Space</span>
        </div>
        <span className="text-sahaya-800 font-semibold bg-sahaya-100 px-3 py-1 rounded-full">
          Step {step} of 6
        </span>
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3 shadow-sm"
        >
          <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="text-base font-medium leading-relaxed">{errorMessage}</div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 1: Welcome */}
      {/* ========================================================================= */}
      {step === 1 && (
        <Card variant="warm" className="p-8 sm:p-10 flex flex-col gap-6">
          <div>
            <Badge variant="teal" className="mb-4">
              Step 1: Introduction
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 mb-4 leading-tight">
              Let&apos;s start with the things that matter to you.
            </h1>
            <p className="text-lg sm:text-xl text-stone-700 leading-relaxed mb-6">
              Many changes in daily life happen so slowly that we accept them as the new normal.
              SAHAYA helps you notice changes in everyday activities over time.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-warmth-300 flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-sahaya-700 flex-shrink-0 mt-0.5" />
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
              <strong>Safety Note:</strong> SAHAYA is designed to support independent living and reflection.
              SAHAYA does not diagnose medical conditions or replace professional care.
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="xl"
            onClick={() => setStep(2)}
            className="w-full sm:w-auto self-start mt-2"
            rightIcon={<ArrowRight className="w-6 h-6" />}
          >
            Begin Setting Up
          </Button>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* STEP 2: Communication Preference */}
      {/* ========================================================================= */}
      {step === 2 && (
        <Card variant="default" className="p-8 flex flex-col gap-6">
          <div>
            <Badge variant="teal" className="mb-3">
              Step 2: Preferences
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-2">
              How would you prefer to use SAHAYA?
            </h2>
            <p className="text-base text-stone-600">
              You can change this preference anytime in your profile.
            </p>
          </div>

          <div>
            <label className="block text-base font-bold text-stone-800 mb-2">
              What should SAHAYA call you?
            </label>
            <input
              type="text"
              placeholder="e.g. Helen, Grandma Mary, Arthur"
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              className="w-full px-5 py-4 text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium mb-6"
            />
          </div>

          <div>
            <label className="block text-base font-bold text-stone-800 mb-3">
              Interaction Style
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'mostly_speaking', label: '🎙️ Mostly Speaking', desc: 'Natural voice-first' },
                { id: 'mostly_typing', label: '⌨️ Mostly Typing', desc: 'Text messages' },
                { id: 'both', label: '✨ Both', desc: 'Speak or type anytime' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setCommPreference(opt.id as any)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all ${
                    commPreference === opt.id
                      ? 'border-sahaya-700 bg-sahaya-50 text-sahaya-900 font-bold shadow-sm'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                  }`}
                >
                  <div className="text-lg font-bold mb-1">{opt.label}</div>
                  <div className="text-xs text-stone-500">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-200 mt-4">
            <Button variant="ghost" size="default" onClick={() => setStep(1)} leftIcon={<ArrowLeft className="w-5 h-5" />} className="w-full sm:w-auto">
              Back
            </Button>
            <Button variant="primary" size="large" onClick={() => setStep(3)} rightIcon={<ArrowRight className="w-5 h-5" />} className="w-full sm:w-auto">
              Continue to Activities
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* STEP 3: Valued Activities Selection */}
      {/* ========================================================================= */}
      {step === 3 && (
        <Card variant="default" className="p-8 flex flex-col gap-6">
          <div>
            <Badge variant="teal" className="mb-3">
              Step 3: Activities That Matter
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-2">
              What are some things that matter to you in everyday life?
            </h2>
            <p className="text-base text-stone-600">
              Select any activities you care about, or add your own unique routines.
            </p>
          </div>

          {/* Suggested Activity Chips */}
          <div className="flex flex-wrap gap-2.5">
            {SUGGESTED_ACTIVITIES.map((item) => {
              const isSelected = selectedActivities.some(
                (a) => a.name.toLowerCase() === item.name.toLowerCase()
              );
              return (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => handleToggleSuggestedActivity(item)}
                  className={`px-4 py-3 rounded-2xl text-base font-semibold transition-all border-2 flex items-center gap-2 ${
                    isSelected
                      ? 'border-sahaya-700 bg-sahaya-700 text-white shadow-sm'
                      : 'border-stone-200 bg-white text-stone-800 hover:border-sahaya-300'
                  }`}
                >
                  <span>{isSelected ? '✓' : '+'}</span>
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>

          {/* Add Custom Activity Form */}
          <form onSubmit={handleAddCustomActivity} className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-stone-200">
            <input
              type="text"
              placeholder="Add your own custom activity..."
              value={customActivityName}
              onChange={(e) => setCustomActivityName(e.target.value)}
              className="flex-1 px-4 py-3 text-base rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 outline-none bg-stone-50 text-stone-900"
            />
            <Button type="submit" variant="secondary" size="default" leftIcon={<Plus className="w-5 h-5" />} className="w-full sm:w-auto">
              Add
            </Button>
          </form>

          {/* Selected Count & Validation */}
          <div className="p-4 rounded-2xl bg-warmth-100/70 border border-warmth-200 flex items-center justify-between">
            <span className="text-base font-bold text-stone-800">
              {selectedActivities.length} {selectedActivities.length === 1 ? 'activity' : 'activities'} selected
            </span>
            {selectedActivities.length === 0 && (
              <span className="text-xs font-bold text-amber-800">Please choose or add at least 1 activity</span>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-200">
            <Button variant="ghost" size="default" onClick={() => setStep(2)} leftIcon={<ArrowLeft className="w-5 h-5" />} className="w-full sm:w-auto">
              Back
            </Button>
            <Button
              variant="primary"
              size="large"
              disabled={selectedActivities.length === 0}
              onClick={() => setStep(4)}
              rightIcon={<ArrowRight className="w-5 h-5" />}
              className="w-full sm:w-auto"
            >
              Set Personal Baseline
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* STEP 4: Personal Baseline Questions */}
      {/* ========================================================================= */}
      {step === 4 && (
        <Card variant="default" className="p-8 flex flex-col gap-6">
          <div>
            <Badge variant="teal" className="mb-3">
              Step 4: Personal Baseline
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-2">
              How are these activities going right now?
            </h2>
            <p className="text-base text-stone-600">
              This helps establish your personal starting point so SAHAYA can notice changes in the future.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            {selectedActivities.map((activity, idx) => (
              <div key={activity.id} className="p-6 rounded-3xl bg-stone-50 border border-stone-200 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-stone-900">
                    {idx + 1}. {activity.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleRemoveActivity(activity.id)}
                    className="text-stone-400 hover:text-red-600 p-1"
                    title="Remove activity"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                {/* Question 1: Regularity */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 mb-2">
                    1. Do you currently do this regularly?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: 'yes', label: 'Yes' },
                      { val: 'sometimes', label: 'Sometimes' },
                      { val: 'rarely', label: 'Rarely' },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.val}
                        onClick={() => handleUpdateBaseline(activity.id, 'currentlyRegular', opt.val)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                          activity.currentlyRegular === opt.val
                            ? 'bg-sahaya-700 text-white border-sahaya-700'
                            : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 2: Ease */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 mb-2">
                    2. Is this generally easy for you right now?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: 'yes', label: 'Yes, easy' },
                      { val: 'sometimes_difficult', label: 'Sometimes difficult' },
                      { val: 'often_difficult', label: 'Often difficult' },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.val}
                        onClick={() => handleUpdateBaseline(activity.id, 'currentlyEasy', opt.val)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                          activity.currentlyEasy === opt.val
                            ? 'bg-sahaya-700 text-white border-sahaya-700'
                            : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 3: Importance */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 mb-2">
                    3. How important is this activity to you?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: 'very_important', label: 'Very important' },
                      { val: 'important', label: 'Important' },
                      { val: 'somewhat_important', label: 'Somewhat important' },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.val}
                        onClick={() => handleUpdateBaseline(activity.id, 'importance', opt.val)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                          activity.importance === opt.val
                            ? 'bg-warmth-700 text-white border-warmth-700'
                            : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-200">
            <Button variant="ghost" size="default" onClick={() => setStep(3)} leftIcon={<ArrowLeft className="w-5 h-5" />} className="w-full sm:w-auto">
              Back
            </Button>
            <Button variant="primary" size="large" onClick={() => setStep(5)} rightIcon={<ArrowRight className="w-5 h-5" />} className="w-full sm:w-auto">
              Review Consent
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* STEP 5: Explicit Consent */}
      {/* ========================================================================= */}
      {step === 5 && (
        <Card variant="warm" className="p-8 border-2 border-warmth-300 flex flex-col gap-6">
          <div>
            <Badge variant="warm" className="mb-3">
              Step 5: Consent & Privacy
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-3">
              How your information is protected
            </h2>
            <p className="text-base sm:text-lg text-stone-700 leading-relaxed">
              To help you notice changes over time, SAHAYA stores the activities and information you choose to share.
            </p>
          </div>

          <div className="space-y-3 bg-white p-6 rounded-2xl border border-warmth-300 text-base text-stone-700">
            <div className="flex items-start gap-3">
              <span className="text-sahaya-700 font-bold">•</span>
              <span><strong>You control your information:</strong> You can review, update, or remove your activities at any time.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-sahaya-700 font-bold">•</span>
              <span><strong>AI Conversation Analysis:</strong> AI helps organize what you describe into meaningful activity reflections.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-sahaya-700 font-bold">•</span>
              <span><strong>Non-Diagnostic Guarantee:</strong> SAHAYA does not diagnose diseases or prescribe medical treatments.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-sahaya-700 font-bold">•</span>
              <span><strong>Not an Emergency Service:</strong> SAHAYA is a reflection tool for daily routines.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-sahaya-700 font-bold">•</span>
              <span><strong>Privacy First:</strong> Your information is never shared with third parties without your permission.</span>
            </div>
          </div>

          <label className="flex items-start gap-4 cursor-pointer p-4 rounded-2xl bg-white border-2 border-warmth-400">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="w-7 h-7 rounded-lg text-sahaya-700 focus:ring-sahaya-500 border-warmth-400 mt-0.5"
            />
            <span className="text-base sm:text-lg font-bold text-stone-900 leading-relaxed">
              I give explicit consent for SAHAYA to process my activity information and assist my personal reflections.
            </span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-warmth-200">
            <Button variant="ghost" size="default" onClick={() => setStep(4)} leftIcon={<ArrowLeft className="w-5 h-5" />} className="w-full sm:w-auto">
              Back
            </Button>
            <Button
              variant="primary"
              size="xl"
              disabled={!consentAccepted || isSubmitting}
              isLoading={isSubmitting}
              onClick={handleFinalSubmit}
              className="w-full sm:w-auto"
            >
              Complete Setup & Save
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* STEP 6: Completion */}
      {/* ========================================================================= */}
      {step === 6 && (
        <Card variant="highlight" className="p-8 sm:p-12 text-center flex flex-col items-center gap-6 border-2 border-sahaya-300">
          <div className="w-20 h-20 rounded-full bg-sahaya-700 text-white flex items-center justify-center shadow-lg">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
            Your starting point is ready.
          </h2>

          <p className="text-lg sm:text-xl text-stone-700 max-w-lg leading-relaxed">
            Over time, SAHAYA can help you reflect on changes in the activities that matter to you.
          </p>

          <Button
            variant="primary"
            size="xl"
            onClick={() => router.replace('/today')}
            className="text-xl px-10 py-5"
          >
            Go to Today
          </Button>
        </Card>
      )}
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <AuthGuard allowIncompleteOnboarding={true}>
      <OnboardingContent />
    </AuthGuard>
  );
}
