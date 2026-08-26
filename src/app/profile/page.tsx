'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingState } from '@/components/ui/EmptyState';
import {
  User,
  Volume2,
  Type,
  LogOut,
  Save,
  CheckCircle2,
  Mail,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { CommunicationPreference, UserProfile } from '@/types';

function ProfileContent() {
  const router = useRouter();
  const { user, userDoc, profile, logout, refreshUserData } = useAuth();

  const [preferredName, setPreferredName] = useState('');
  const [commPreference, setCommPreference] = useState<CommunicationPreference>('both');
  const [largeTextEnabled, setLargeTextEnabled] = useState(true);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      if (user) {
        try {
          const prof = await apiClient.getProfile();
          if (prof) {
            setPreferredName(prof.preferredName || user.displayName || '');
            setCommPreference(prof.communicationPreference || 'both');
            setLargeTextEnabled(prof.largeTextEnabled ?? true);
          } else {
            setPreferredName(user.displayName || '');
          }
        } catch (err) {
          console.error('[ProfilePage] Error loading profile:', err);
        } finally {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      await apiClient.saveProfile({
        preferredName: preferredName.trim() || user.displayName || 'Friend',
        communicationPreference: commPreference,
        largeTextEnabled,
      });
      await refreshUserData();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err: any) {
      console.error('[ProfilePage] Error saving profile:', err);
      setErrorMessage('Failed to save your preferences to the database. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (window.confirm('Are you sure you want to sign out of SAHAYA?')) {
      await logout();
      router.replace('/login');
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading your profile preferences..." />;
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
              Profile & Preferences
            </h1>
            <Badge variant="teal">Account</Badge>
          </div>
          <p className="text-base text-stone-600 mt-1">
            Manage your personal details, communication comfort, and account session.
          </p>
        </div>

        <Button
          variant="outline"
          size="default"
          onClick={handleSignOut}
          className="text-stone-700 hover:bg-stone-100"
          leftIcon={<LogOut className="w-5 h-5" />}
        >
          Sign Out
        </Button>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 flex items-center gap-3 shadow-sm"
        >
          <CheckCircle2 className="w-6 h-6 text-emerald-700 flex-shrink-0" />
          <span className="text-base font-semibold">Your preferences have been saved to your profile.</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-center gap-3 shadow-sm"
        >
          <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0" />
          <span className="text-base font-semibold">{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="flex flex-col gap-6">
        {/* Account Info */}
        <Card variant="default">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-sahaya-100 text-sahaya-800">
              <User className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">Account Identity</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-2">
                Preferred Name / How SAHAYA Greets You
              </label>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                className="w-full px-5 py-4 text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-stone-700 mb-2">
                Signed-in Account Email
              </label>
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-stone-100 border border-stone-200 text-stone-700 font-medium">
                <Mail className="w-5 h-5 text-stone-400" />
                <span>{user?.email || 'Authenticated User Session'}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Interaction Preferences */}
        <Card variant="default">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-warmth-200 text-warmth-900">
              <Volume2 className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">Interaction & Display Preferences</h2>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-3">
                Preferred Communication Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'mostly_speaking', label: '🎙️ Mostly Speaking' },
                  { id: 'mostly_typing', label: '⌨️ Mostly Typing' },
                  { id: 'both', label: '✨ Both (Voice & Text)' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setCommPreference(opt.id as any)}
                    className={`p-4 rounded-2xl border-2 text-center font-bold text-sm transition-all ${
                      commPreference === opt.id
                        ? 'border-sahaya-700 bg-sahaya-50 text-sahaya-900 shadow-sm'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-4 cursor-pointer p-4 rounded-2xl hover:bg-stone-50 border border-stone-200">
              <input
                type="checkbox"
                checked={largeTextEnabled}
                onChange={(e) => setLargeTextEnabled(e.target.checked)}
                className="w-6 h-6 rounded-lg text-sahaya-700 focus:ring-sahaya-500 border-stone-300"
              />
              <span className="text-base font-semibold text-stone-900">
                Enable Large Readable Text Throughout the App
              </span>
            </label>
          </div>
        </Card>

        {/* Save Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="xl"
            isLoading={isSaving}
            leftIcon={<Save className="w-6 h-6" />}
            className="w-full sm:w-auto"
          >
            Save Preferences
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="default"
            onClick={handleSignOut}
            className="text-stone-600 hover:text-stone-900 w-full sm:w-auto"
          >
            Sign Out
          </Button>
        </div>
      </form>

      {/* Safety Notice */}
      <div className="p-4 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm text-stone-600 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-sahaya-700 flex-shrink-0" />
        <span>
          Your data belongs to you. SAHAYA is designed for personal activity reflection and does not share your data.
        </span>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}
