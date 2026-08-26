import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AuthProviderWrapper } from '@/components/auth/AuthProviderWrapper';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-plus-jakarta-sans',
});

export const metadata: Metadata = {
  title: 'SAHAYA | AI Life Change Navigator',
  description:
    'A voice-first, dignified AI Life Change Navigator for independently living older adults. Helping you express: "I used to do this. Now I don\'t."',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={plusJakartaSans.className}>
      <body className="bg-warmth-50 text-stone-900 flex flex-col min-h-screen">
        {/* Skip to Content for Screen Readers / Keyboard Navigation */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-sahaya-800 focus:text-white focus:p-4 focus:rounded-xl"
        >
          Skip to main content
        </a>

        <AuthProviderWrapper>
          <Navbar />

          <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-8 pb-28 md:pb-12">
            {children}
          </main>

          <Footer />
        </AuthProviderWrapper>
      </body>
    </html>
  );
}
