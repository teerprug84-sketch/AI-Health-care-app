import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { LanguageCode } from '../types';
import { t } from '../i18n/translations';

interface SplashScreenProps {
  language: LanguageCode;
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  language,
  onComplete,
}) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="min-h-screen w-full bg-[#071022] text-slate-100 flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Subtle dark navy depth glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(29,155,240,0.14),transparent_58%)]"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-md"
      >
        <BrandLogo size="lg" animated />

        <h1 className="mt-7 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {t(language, 'appName')}
        </h1>
        <p className="mt-2.5 text-base sm:text-lg text-sky-300 font-medium">
          {t(language, 'tagline')}
        </p>

        {/* Subtle ECG pulse progress bar */}
        <div className="mt-8 w-52 h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full bg-gradient-to-r from-sky-500 to-blue-400 rounded-full"
          />
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="mt-8 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{t(language, 'skipSplash')}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>
    </div>
  );
};
