import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Languages,
  Moon,
  ShieldCheck,
  Stethoscope,
  Sun,
  UserCheck,
  Video,
} from 'lucide-react';
import { BrandLogo, SpecializationIcon } from './BrandLogo';
import type { LanguageCode, Specialization, ThemeMode, UserRole } from '../types';
import { t } from '../i18n/translations';

export type LegalPageKey = 'privacy' | 'terms' | 'disclaimer' | 'about';

interface WelcomeScreenProps {
  language: LanguageCode;
  theme: ThemeMode;
  specializations: Specialization[];
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'register', role?: UserRole) => void;
  onOpenLegal: (page: LegalPageKey) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  theme,
  specializations,
  onToggleLanguage,
  onToggleTheme,
  onOpenAuth,
  onOpenLegal,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#071022] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-[#09152B]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            <BrandLogo size="sm" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              AI Health Care
            </span>
          </button>

          {/* Zone 2: Concise Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#specialties"
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'allSpecializations')}
            </a>
            <button
              type="button"
              onClick={() => onOpenLegal('about')}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'aboutUs')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'medicalDisclaimer')}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'admin')}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'adminAccess')}
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'customer')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'login')}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-14 lg:pb-16">
          {/* Quick Preference Controls Bar (below top header) */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 text-xs text-slate-500 dark:text-slate-400">
            <p className="font-medium">
              {t(language, 'tagline')} · {t(language, 'demoProjectBadge')}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-slate-700 dark:text-slate-200 hover:border-sky-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5 text-sky-500" />
                <span>{language === 'en' ? 'EN / हिन्दी' : 'हिन्दी / EN'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-slate-700 dark:text-slate-200 hover:border-sky-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t(language, 'lightMode')}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-sky-600" />
                    <span>{t(language, 'darkMode')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-slate-900 dark:text-white text-balance">
                {t(language, 'welcomeHeadline')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t(language, 'welcomeSubhead')}
              </p>

              {/* Primary Welcome Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'customer')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t(language, 'login')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'customer')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B35] hover:border-sky-500 text-slate-900 dark:text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t(language, 'register')}</span>
                </button>
              </div>

              {/* Role Portal Quick Entry */}
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'customer')}
                  className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] hover:border-sky-500/60 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-5 h-5 text-sky-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t(language, 'getStartedCustomer')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Book doctors & AI Chat
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'doctor')}
                  className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] hover:border-sky-500/60 transition-colors cursor-pointer"
                >
                  <Stethoscope className="w-5 h-5 text-sky-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t(language, 'registerDoctor')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Schedule & consultations
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'admin')}
                  className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] hover:border-sky-500/60 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-5 h-5 text-sky-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t(language, 'adminAccess')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Approvals & analytics
                  </p>
                </button>
              </div>
            </div>

            {/* Right Visual Anchor */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0D1B35]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_medical_care_1796889588399.jpg"
                    alt="Modern digital health care consultation console"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#0F274D] to-[#071022]">
                    <BrandLogo size="lg" animated />
                    <p className="mt-4 text-sm text-sky-300 font-medium">
                      AI Health Care · Clinical Workflow Demo
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#071022]/90 via-[#071022]/25 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6">
                  <p className="text-xs text-sky-300 font-medium">
                    Cross-Platform · Android, iOS & Web Responsive
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-display font-semibold text-white">
                    Role-based portals with real-time slot collision guards, demo UPI checkout, and bilingual AI health education.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Feature Capability Strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <Bot className="w-5 h-5 text-sky-500 mb-3" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Bilingual AI Assistant
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                English & Hindi health education with voice input, text-to-speech replies, and strict safety rules.
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <CalendarCheck className="w-5 h-5 text-sky-500 mb-3" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Smart Slot Booking
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Live slot locking prevents double bookings, paired with simulated UPI checkout & receipts.
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <Video className="w-5 h-5 text-sky-500 mb-3" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                In-App Call Demo
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Simulated audio & video consultation screens with mute, camera toggle, and hidden phone privacy.
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <ShieldCheck className="w-5 h-5 text-sky-500 mb-3" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Verified Doctor Flow
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Admin approval queue, private credential vault, and account status governance.
              </p>
            </div>
          </div>
        </section>

        {/* 10 Clinical Specializations */}
        <section
          id="specialties"
          className="border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-[#09152B]/60 py-12"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {t(language, 'allSpecializations')}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  10 medical categories available for discovery after signing in
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('login', 'customer')}
                className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Sign in to browse doctors →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {specializations
                .filter((s) => s.active)
                .map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => onOpenAuth('login', 'customer')}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] hover:border-sky-500/60 transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
                      <SpecializationIcon iconName={spec.iconName} className="w-5 h-5" />
                    </div>
                    <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {language === 'hi' ? spec.nameHi : spec.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {language === 'hi' ? spec.descriptionHi : spec.description}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer with 4 Legal Pages */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 bg-white dark:bg-[#071022]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              AI Health Care · {t(language, 'tagline')}
            </p>
            <p className="mt-1">
              Educational School Technology Project Prototype — Fictional demo data only; not for clinical use.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-sky-500 transition-colors cursor-pointer"
            >
              {t(language, 'privacyPolicy')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-sky-500 transition-colors cursor-pointer"
            >
              {t(language, 'termsConditions')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="hover:text-sky-500 transition-colors cursor-pointer"
            >
              {t(language, 'medicalDisclaimer')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('about')}
              className="hover:text-sky-500 transition-colors cursor-pointer"
            >
              {t(language, 'aboutUs')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
