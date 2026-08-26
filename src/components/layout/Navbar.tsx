'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  Compass,
  Calendar,
  MessageSquareHeart,
  Map as MapIcon,
  History,
  User as UserIcon,
  LogIn,
  Sparkles,
  ListChecks,
} from 'lucide-react';
import { clsx } from 'clsx';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, loading } = useAuth();

  const navItems = [
    { href: '/today', label: 'Today', icon: Calendar },
    { href: '/conversation', label: 'Conversation', icon: MessageSquareHeart },
    { href: '/insights', label: 'Life Map', icon: MapIcon },
    { href: '/timeline', label: 'Timeline', icon: History },
    { href: '/actions', label: 'Actions', icon: ListChecks },
    { href: '/profile', label: 'Profile', icon: UserIcon },
  ];

  const displayName = profile?.preferredName || user?.displayName || 'My Space';

  return (
    <header className="sticky top-0 z-50 bg-warmth-50/95 backdrop-blur-md border-b border-warmth-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        {/* Brand Logo & Tagline */}
        <Link
          href="/"
          className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sahaya-400 rounded-2xl p-1"
        >
          <div className="w-12 h-12 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center shadow-sm group-hover:bg-sahaya-800 transition-colors">
            <Compass className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold tracking-tight text-stone-900">
                SAHAYA
              </span>
              <span className="text-xs font-bold uppercase tracking-wider bg-sahaya-100 text-sahaya-800 px-2 py-0.5 rounded-full border border-sahaya-300/60">
                Life Navigator
              </span>
            </div>
            <p className="text-xs text-stone-500 hidden sm:block">
              Voice-first support for independent living
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-base font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sahaya-400 min-h-[48px]',
                  isActive
                    ? 'bg-sahaya-700 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-warmth-200/60 hover:text-stone-900'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className={clsx('w-5 h-5', isActive ? 'text-white' : 'text-stone-500')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Action: Sign In or Profile Indicator */}
        <div className="flex items-center gap-3">
          {!loading && !user && (
            <Link
              href="/login"
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-sahaya-700 hover:bg-sahaya-800 text-white font-bold text-base transition-all shadow-sm min-h-[48px]"
            >
              <LogIn className="w-5 h-5" />
              <span>Sign In</span>
            </Link>
          )}

          {!loading && user && (
            <Link
              href="/profile"
              className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-2xl bg-warmth-200/80 hover:bg-warmth-300 text-stone-800 font-bold text-sm border border-warmth-300 min-h-[44px]"
            >
              <div className="w-6 h-6 rounded-full bg-sahaya-700 text-white flex items-center justify-center text-xs">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <span className="max-w-[120px] truncate">{displayName}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-stone-200/80 px-1 sm:px-2 py-1.5 flex items-center justify-around"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] sm:text-xs font-semibold flex-1 min-h-[48px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sahaya-400',
                isActive ? 'text-sahaya-800 font-bold' : 'text-stone-500 hover:text-stone-900'
              )}
            >
              <Icon className={clsx('w-5 h-5 sm:w-6 sm:h-6 mb-0.5', isActive ? 'text-sahaya-700 stroke-[2.5]' : 'text-stone-400')} />
              <span className="truncate max-w-[54px] sm:max-w-none text-center leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
