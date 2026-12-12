import { useCallback, useEffect, useState } from 'react';
import { apiRequest, setSessionToken } from './api';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { CustomerPanel } from './components/CustomerPanel';
import { DoctorPanel } from './components/DoctorPanel';
import { LegalPages } from './components/LegalPages';
import {
  SimulatedCallModal,
  type CallSessionState,
} from './components/SimulatedCallModal';
import { SplashScreen } from './components/SplashScreen';
import { WelcomeScreen, type LegalPageKey } from './components/WelcomeScreen';
import type {
  AuthUser,
  ChatbotSettings,
  LanguageCode,
  Specialization,
  ThemeMode,
  UserRole,
} from './types';

type ScreenState = 'splash' | 'welcome' | 'auth' | 'legal' | 'dashboard';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('splash');
  const [prevScreenBeforeLegal, setPrevScreenBeforeLegal] = useState<ScreenState>('welcome');
  const [legalPage, setLegalPage] = useState<LegalPageKey>('about');

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('customer');

  const [user, setUser] = useState<AuthUser | null>(null);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [chatbotSettings, setChatbotSettings] = useState<ChatbotSettings | null>(null);

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeCall, setActiveCall] = useState<CallSessionState | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const loadPublicConfig = useCallback(async () => {
    try {
      const [specRes, chatRes] = await Promise.all([
        apiRequest<{ specializations: Specialization[] }>('/api/specializations'),
        apiRequest<{ settings: ChatbotSettings }>('/api/chatbot/settings'),
      ]);
      setSpecializations(specRes.specializations);
      setChatbotSettings(chatRes.settings);
    } catch {
      // ignore transient startup fetch error
    }
  }, []);

  useEffect(() => {
    loadPublicConfig();
  }, [loadPublicConfig]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'));
  };

  const handleOpenAuth = (mode: 'login' | 'register', role: UserRole = 'customer') => {
    setAuthMode(mode);
    setAuthRole(role);
    setScreen('auth');
  };

  const handleOpenLegal = (page: LegalPageKey) => {
    setPrevScreenBeforeLegal(screen);
    setLegalPage(page);
    setScreen('legal');
  };

  const handleAuthSuccess = (token: string, loggedInUser: AuthUser) => {
    setSessionToken(token);
    setUser(loggedInUser);
    setScreen('dashboard');
  };

  const handleLogout = () => {
    setSessionToken(null);
    setUser(null);
    setActiveCall(null);
    setScreen('welcome');
  };

  return (
    <>
      {screen === 'splash' && (
        <SplashScreen
          language={language}
          onComplete={() => setScreen('welcome')}
        />
      )}

      {screen === 'welcome' && (
        <WelcomeScreen
          language={language}
          theme={theme}
          specializations={specializations}
          onToggleLanguage={handleToggleLanguage}
          onToggleTheme={handleToggleTheme}
          onOpenAuth={handleOpenAuth}
          onOpenLegal={handleOpenLegal}
        />
      )}

      {screen === 'auth' && (
        <AuthScreen
          language={language}
          initialMode={authMode}
          initialRole={authRole}
          specializations={specializations}
          onBack={() => setScreen('welcome')}
          onSuccess={handleAuthSuccess}
          onOpenLegal={handleOpenLegal}
        />
      )}

      {screen === 'legal' && (
        <LegalPages
          page={legalPage}
          language={language}
          onSelectPage={setLegalPage}
          onBack={() =>
            setScreen(user ? 'dashboard' : prevScreenBeforeLegal === 'legal' ? 'welcome' : prevScreenBeforeLegal)
          }
        />
      )}

      {screen === 'dashboard' && user?.role === 'customer' && (
        <CustomerPanel
          user={user}
          language={language}
          theme={theme}
          specializations={specializations}
          chatbotSettings={chatbotSettings}
          onToggleLanguage={handleToggleLanguage}
          onToggleTheme={handleToggleTheme}
          onOpenLegal={handleOpenLegal}
          onStartCall={setActiveCall}
          onLogout={handleLogout}
        />
      )}

      {screen === 'dashboard' && user?.role === 'doctor' && (
        <DoctorPanel
          user={user}
          language={language}
          theme={theme}
          specializations={specializations}
          onToggleLanguage={handleToggleLanguage}
          onToggleTheme={handleToggleTheme}
          onOpenLegal={handleOpenLegal}
          onStartCall={setActiveCall}
          onLogout={handleLogout}
        />
      )}

      {screen === 'dashboard' && user?.role === 'admin' && (
        <AdminPanel
          user={user}
          language={language}
          theme={theme}
          onToggleLanguage={handleToggleLanguage}
          onToggleTheme={handleToggleTheme}
          onOpenLegal={handleOpenLegal}
          onRefreshPublicData={loadPublicConfig}
          onLogout={handleLogout}
        />
      )}

      {activeCall && (
        <SimulatedCallModal
          call={activeCall}
          onAccept={() =>
            setActiveCall((prev) => (prev ? { ...prev, phase: 'active' } : null))
          }
          onEnd={() => setActiveCall(null)}
        />
      )}
    </>
  );
}
