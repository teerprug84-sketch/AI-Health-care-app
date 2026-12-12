import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Languages,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AuthUser, LanguageCode, NotificationItem, ThemeMode } from '../types';
import { t } from '../i18n/translations';
import type { LegalPageKey } from './WelcomeScreen';

export interface NavItem {
  key: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

interface DashboardShellProps {
  user: AuthUser;
  language: LanguageCode;
  theme: ThemeMode;
  navItems: NavItem[];
  activeTab: string;
  notifications: NotificationItem[];
  onSelectTab: (key: string) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onMarkAllRead: () => void;
  onOpenLegal: (page: LegalPageKey) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  user,
  language,
  theme,
  navItems,
  activeTab,
  notifications,
  onSelectTab,
  onToggleLanguage,
  onToggleTheme,
  onMarkAllRead,
  onOpenLegal,
  onLogout,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#071022] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#09152B] z-30">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800/90 flex items-center gap-3">
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
              AI Health Care
            </p>
            <p className="text-[11px] text-sky-600 dark:text-sky-400 capitalize truncate">
              {user.role} Portal
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0E1E3D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="hover:text-sky-500 cursor-pointer"
            >
              {t(language, 'medicalDisclaimer')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-sky-500 cursor-pointer"
            >
              {t(language, 'privacyPolicy')}
            </button>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-rose-500/60 hover:text-rose-500 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t(language, 'logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (compact <= 56px on mobile) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#09152B]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                {user.email} · {user.role.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Switch language"
              className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Languages className="w-4 h-4 text-sky-500" />
              <span className="hidden sm:inline">{language === 'en' ? 'EN' : 'हिन्दी'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-500 inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-sky-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label={t(language, 'notifications')}
              className="relative min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-500 inline-flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-600 text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B35] shadow-2xl z-40">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-display font-bold text-sm">
                    {t(language, 'notifications')}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>{t(language, 'markAllRead')}</span>
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {t(language, 'noNotifications')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 text-xs ${
                          n.read ? 'opacity-70' : 'bg-sky-500/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {language === 'hi' ? n.titleHi : n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono-num shrink-0">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                          {language === 'hi' ? n.messageHi : n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 items, <= 15% height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#09152B]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`flex flex-col items-center justify-center h-full px-1 cursor-pointer transition-colors ${
                active
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-1 truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
