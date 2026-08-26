import React from 'react';
import { ShieldCheck, Heart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-stone-200/80 bg-warmth-100/60 py-10 px-4 sm:px-6 mt-auto mb-16 md:mb-0">
      <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-6">
        {/* Prominent Safety Boundary Disclaimer */}
        <div className="bg-white/90 border border-warmth-300/80 rounded-2xl p-5 sm:p-6 shadow-sm max-w-2xl text-left flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-sahaya-100 text-sahaya-800 flex-shrink-0 mt-0.5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-bold text-stone-900 mb-1">
              Important Safety & Care Notice
            </h4>
            <p className="text-sm text-stone-600 leading-relaxed">
              SAHAYA is an AI Life Change Navigator designed to support personal independence and meaningful activities.
              <strong> SAHAYA is not a diagnostic system, medical professional, or emergency service.</strong> It does not diagnose medical conditions or provide clinical treatment.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between w-full pt-4 border-t border-warmth-200 text-xs sm:text-sm text-stone-500 gap-4">
          <p>© {new Date().getFullYear()} SAHAYA — Dignity & Independence in Aging.</p>
          <div className="flex items-center gap-6 font-medium">
            <span>Voice-First Accessible Design</span>
            <span>Privacy-First Architecture</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
