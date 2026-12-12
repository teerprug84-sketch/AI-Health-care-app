import React from 'react';
import { ArrowLeft, BookOpen, FileText, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { LegalPageKey } from './WelcomeScreen';
import type { LanguageCode } from '../types';

interface LegalPagesProps {
  page: LegalPageKey;
  language: LanguageCode;
  onSelectPage: (page: LegalPageKey) => void;
  onBack: () => void;
}

const LEGAL_CONTENT: Record<
  LegalPageKey,
  {
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
    sections: { heading: string; body: string }[];
  }
> = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How AI Health Care handles demonstration profile data and privacy controls',
    icon: ShieldCheck,
    sections: [
      {
        heading: '1. Information Collected in This Demonstration App',
        body: 'AI Health Care collects only demonstration account details entered during registration or profile editing, such as name, email address, phone number, city, age, blood group, appointment preferences, and optional doctor qualification files. All preloaded accounts and medical notes are fictional sample data created for a school science and technology presentation.',
      },
      {
        heading: '2. Why Data Is Used',
        body: 'Entered information is used solely to demonstrate role-based dashboards (Customer, Doctor, Admin), appointment scheduling with double-booking prevention, simulated UPI receipt generation, and in-app notifications.',
      },
      {
        heading: '3. Data Protection & Private Document Access',
        body: 'Account passwords are salted and hashed with scrypt on the server and are never stored in plain text. Session tokens are signed with HMAC-SHA256 and kept strictly in memory. Doctor qualification documents are stored in a private vault accessible only to the owning Doctor and authorized Administrators—never exposed to Customers.',
      },
      {
        heading: '4. Requesting Deletion or Account Deactivation',
        body: 'Users may request account deactivation or data removal through the Settings > Help & Support section or by contacting the project Administrator, who can deactivate accounts or reset demonstration storage at any time.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    subtitle: 'Usage rules, simulated transactions, and demonstration boundaries',
    icon: FileText,
    sections: [
      {
        heading: '1. Educational Prototype Scope',
        body: 'AI Health Care is a student-built educational technology prototype demonstrating modern digital healthcare workflows across Web, Android, and iOS responsive viewports. It is not a licensed clinic, hospital, or commercial telemedicine provider.',
      },
      {
        heading: '2. Account Responsibilities',
        body: 'Users must provide fictional or non-sensitive test details when evaluating the demonstration, refrain from uploading real confidential patient medical records, and respect role boundaries between Customer, Doctor, and Admin panels.',
      },
      {
        heading: '3. Demo Appointments, Calls & UPI Rules',
        body: 'All appointment slots, simulated audio/video calls, and UPI-style payments are strictly non-clinical and non-financial demonstrations. Do not enter real banking passwords, real UPI PINs, or payment card credentials anywhere in the application.',
      },
      {
        heading: '4. Doctor Verification Workflow',
        body: 'Newly registered Doctor profiles start in Pending Approval status and remain hidden from patient discovery until reviewed and approved by an authorized Administrator.',
      },
    ],
  },
  disclaimer: {
    title: 'Medical Disclaimer',
    subtitle: 'Critical safety notice regarding educational AI responses and clinical care',
    icon: ShieldAlert,
    sections: [
      {
        heading: '1. Not a Medical Service',
        body: 'AI Health Care is an educational school-project prototype and is NOT approved for clinical diagnosis, treatment, or emergency medical dispatch. All sample doctor profiles, clinic rooms, and consultation records are fictional demonstrations.',
      },
      {
        heading: '2. AI Health Chatbot Limitations',
        body: 'The AI Health Chatbot (in both Demo Mode and Real AI Mode) provides general wellness education and plain-language symptom awareness only. It never diagnoses diseases, never prescribes medications, never recommends specific drug dosages, and never replaces a qualified physician.',
      },
      {
        heading: '3. Emergency Guidance',
        body: 'If you or someone nearby experiences chest pain, difficulty breathing, sudden weakness, severe bleeding, fainting, or any life-threatening emergency, contact local emergency services (such as 112, 108, or 911) or visit the nearest hospital immediately.',
      },
    ],
  },
  about: {
    title: 'About AI Health Care',
    subtitle: 'Your Smart AI Health Partner — School Science & Technology Showcase',
    icon: BookOpen,
    sections: [
      {
        heading: '1. Project Vision',
        body: 'AI Health Care demonstrates how thoughtfully engineered software can connect patients, healthcare specialists, and clinic administrators in a single accessible, bilingual (English & Hindi) digital platform.',
      },
      {
        heading: '2. Key Technologies Demonstrated',
        body: 'The prototype combines a dark-premium responsive React + Tailwind interface, a secure Node/Express API with scrypt password hashing and role-based access control, slot-collision prevention for appointments, simulated UPI receipts, in-app teleconsultation demos, and an educational AI assistant with voice input and text-to-speech.',
      },
      {
        heading: '3. Responsible AI Design',
        body: 'Safety guardrails are built into both the Demo Mode knowledge base and the server-side Gemini AI prompt so that health literacy remains accurate, humble, and supportive of real-world medical professionals.',
      },
    ],
  },
};

export const LegalPages: React.FC<LegalPagesProps> = ({
  page,
  onSelectPage,
  onBack,
}) => {
  const active = LEGAL_CONTENT[page];
  const Icon = active.icon;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#071022] text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm font-medium hover:border-sky-500 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex flex-wrap gap-1.5">
            {(['privacy', 'terms', 'disclaimer', 'about'] as LegalPageKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onSelectPage(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  page === key
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-[#0D1B35] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {LEGAL_CONTENT[key].title}
              </button>
            ))}
          </div>
        </div>

        <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6 sm:p-10">
          <div className="flex items-start gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {active.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {active.subtitle}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            {active.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {sec.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};
