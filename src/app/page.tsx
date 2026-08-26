import Link from 'next/link';
import {
  Mic,
  MessageSquareHeart,
  Compass,
  ArrowRight,
  HeartHandshake,
  MapPin,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto flex flex-col items-center pt-4 sm:pt-8">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sahaya-100 text-sahaya-900 border border-sahaya-300 text-sm font-semibold mb-6">
          <Sparkles className="w-4 h-4 text-sahaya-700" />
          <span>Voice-First AI Life Change Navigator</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight mb-4">
          Notice the changes before they become the new normal.
        </h1>

        <p className="text-xl sm:text-2xl font-bold text-sahaya-700 mb-6 italic">
          &ldquo;I used to do this. Now I don&apos;t.&rdquo;
        </p>

        <p className="text-lg sm:text-xl text-stone-700 leading-relaxed max-w-2xl mb-10">
          SAHAYA helps you reflect on the everyday activities that matter to you and notice when they begin to change. A calm, unhurried voice companion to understand the barriers and explore practical ways to preserve your independence.
        </p>

        {/* Primary Call to Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center max-w-md">
          <Link href="/conversation" className="w-full sm:w-auto">
            <Button
              variant="primary"
              size="xl"
              className="w-full text-xl"
              leftIcon={<Mic className="w-7 h-7" />}
            >
              Start Talking with SAHAYA
            </Button>
          </Link>

          <Link href="/onboarding" className="w-full sm:w-auto">
            <Button
              variant="secondary"
              size="xl"
              className="w-full text-lg"
            >
              Get Started / Setup
            </Button>
          </Link>
        </div>
      </section>

      {/* The Core 4 Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <Card variant="warm" className="flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-warmth-200 text-warmth-900 flex items-center justify-center mb-5">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-stone-900 mb-3">
              1. Unhurried, Respectful Listening
            </h2>
            <p className="text-base text-stone-700 leading-relaxed">
              Express your feelings by speaking naturally or typing. SAHAYA asks thoughtful follow-up questions to understand why an activity became harder or stopped.
            </p>
          </div>
        </Card>

        <Card variant="highlight" className="flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-sahaya-200 text-sahaya-900 flex items-center justify-center mb-5">
              <Compass className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-stone-900 mb-3">
              2. Your Personal Life Change Map
            </h2>
            <p className="text-base text-stone-700 leading-relaxed">
              Transform conversations into a clear map of activities that matter to you—from grocery trips and cooking to gardening and visiting old friends.
            </p>
          </div>
        </Card>

        <Card variant="default" className="flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-800 flex items-center justify-center mb-5">
              <MapPin className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-stone-900 mb-3">
              3. Uncovering Everyday Barriers
            </h2>
            <p className="text-base text-stone-700 leading-relaxed">
              Understand whether barriers are environmental, transportation-related, confidence shifts, or sensory hurdles, without any clinical labels.
            </p>
          </div>
        </Card>

        <Card variant="warm" className="flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-warmth-200 text-warmth-900 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-stone-900 mb-3">
              4. Safe, Practical Support Pathways
            </h2>
            <p className="text-base text-stone-700 leading-relaxed">
              Discover simple pacing strategies, helpful equipment, community transport, or neighbor connections to reclaim the routines you love.
            </p>
          </div>
        </Card>
      </section>

      {/* Safety Notice Banner */}
      <section className="bg-white border-2 border-warmth-200 rounded-3xl p-6 sm:p-8 flex items-start gap-4">
        <div className="p-3 rounded-2xl bg-sahaya-100 text-sahaya-800 flex-shrink-0">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-stone-900 mb-2">
            Non-Diagnostic & Safe by Design
          </h3>
          <p className="text-base text-stone-600 leading-relaxed">
            SAHAYA is purely a supportive navigation tool for independent living. It does not diagnose illnesses or provide medical advice. It is your safe space to reflect on what you enjoy doing and find practical ways forward.
          </p>
        </div>
      </section>
    </div>
  );
}
