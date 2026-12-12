import React, { useState } from 'react';
import {
  Bell,
  Database,
  HelpCircle,
  KeyRound,
  Languages,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { apiRequest } from '../api';
import type { LanguageCode, ThemeMode } from '../types';
import { t } from '../i18n/translations';
import type { LegalPageKey } from './WelcomeScreen';

interface SettingsViewProps {
  language: LanguageCode;
  theme: ThemeMode;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenLegal: (page: LegalPageKey) => void;
  onOpenEditProfile?: () => void;
  onLogout: () => void;
}

const SUPABASE_SQL_SNIPPET = `-- AI Health Care Supabase Schema + Row Level Security (RLS)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('customer','doctor','admin')) not null,
  full_name text not null,
  phone text,
  account_status text default 'active'
);
alter table profiles enable row level security;
create policy "Users view own profile" on profiles for select using (auth.uid() = id);
create policy "Admins manage all" on profiles for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);`;

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onOpenLegal,
  onOpenEditProfile,
  onLogout,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [bookingAlertsEnabled, setBookingAlertsEnabled] = useState(true);
  const [showSql, setShowSql] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setPwMsg(null);
    setPwLoading(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t(language, 'settings')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Appearance, bilingual preferences, security, notifications, and backend setup reference
        </p>
      </div>

      {/* Appearance & Language */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-sky-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <p className="font-semibold text-sm">{t(language, 'appearance')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {theme === 'dark' ? t(language, 'darkMode') : t(language, 'lightMode')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {theme === 'dark' ? t(language, 'lightMode') : t(language, 'darkMode')}
          </button>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Languages className="w-5 h-5 text-sky-500" />
            <div>
              <p className="font-semibold text-sm">{t(language, 'language')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'en' ? t(language, 'english') : t(language, 'hindi')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {language === 'en' ? 'Switch to हिन्दी' : 'Switch to English'}
          </button>
        </div>
      </div>

      {/* Edit Profile shortcut + Notification Preferences */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-sky-500" />
            <h2 className="font-display font-bold text-base">
              {t(language, 'notificationSettings')}
            </h2>
          </div>
          {onOpenEditProfile && (
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              {t(language, 'editProfile')} →
            </button>
          )}
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">In-App Appointment Alerts</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Booking confirmations, accept/reject updates, and demo payment receipts
              </p>
            </div>
            <input
              type="checkbox"
              checked={bookingAlertsEnabled}
              onChange={(e) => setBookingAlertsEnabled(e.target.checked)}
              className="w-4 h-4 accent-sky-600"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Consultation Reminders</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                In-app reminders work immediately; external push notifications require FCM / OneSignal keys.
              </p>
            </div>
            <input
              type="checkbox"
              checked={remindersEnabled}
              onChange={(e) => setRemindersEnabled(e.target.checked)}
              className="w-4 h-4 accent-sky-600"
            />
          </label>
        </div>
      </div>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-sky-500" />
          <h2 className="font-display font-bold text-base">
            {t(language, 'changePassword')}
          </h2>
        </div>

        {pwErr && <p className="text-xs text-rose-500">{pwErr}</p>}
        {pwMsg && <p className="text-xs text-emerald-500">{pwMsg}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={pwLoading}
          className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
        >
          {pwLoading ? 'Updating...' : t(language, 'changePassword')}
        </button>
      </form>

      {/* Supabase / Backend Architecture & Setup Info */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-sky-500" />
            <h2 className="font-display font-bold text-base">
              Backend & Supabase Free Plan Setup Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowSql((s) => !s)}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            {showSql ? 'Hide SQL Reference' : 'View RLS SQL Schema'}
          </button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Supabase credentials are not configured in <code className="font-mono-num">.env</code>, so the app runs on its built-in persistent Express + JSON Demo Store with scrypt password hashing and server-enforced RBAC. To migrate to Supabase Free Plan: create a Supabase project, run the schema with Row Level Security (RLS), and configure <code className="font-mono-num">SUPABASE_URL</code> + <code className="font-mono-num">SUPABASE_ANON_KEY</code> (never expose service-role keys in frontend code). Note: Free-plan database quotas and pause policies apply to inactive projects.
        </p>
        {showSql && (
          <pre className="p-4 rounded-xl bg-slate-950 text-sky-200 text-xs font-mono-num overflow-x-auto">
            {SUPABASE_SQL_SNIPPET}
          </pre>
        )}
      </div>

      {/* Help, Support & Legal Pages */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-sky-500" />
          <h2 className="font-display font-bold text-base">
            {t(language, 'helpSupport')} & {t(language, 'legalPages')}
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          School Project Support Desk: demo-support@aihealthcare.edu (fictional contact) · To request account removal, use the Admin account management panel.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {(['privacy', 'terms', 'disclaimer', 'about'] as LegalPageKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onOpenLegal(key)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-xs font-medium cursor-pointer"
            >
              {key === 'privacy'
                ? t(language, 'privacyPolicy')
                : key === 'terms'
                ? t(language, 'termsConditions')
                : key === 'disclaimer'
                ? t(language, 'medicalDisclaimer')
                : t(language, 'aboutUs')}
            </button>
          ))}
        </div>
      </div>

      {/* Logout */}
      <div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t(language, 'logout')}</span>
        </button>
      </div>
    </div>
  );
};
