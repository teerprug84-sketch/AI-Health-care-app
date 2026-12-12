import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FileUp,
  Info,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  User,
} from 'lucide-react';
import { apiRequest } from '../api';
import { BrandLogo } from './BrandLogo';
import type { AuthUser, LanguageCode, Specialization, UserRole } from '../types';
import { t } from '../i18n/translations';
import type { LegalPageKey } from './WelcomeScreen';

interface AuthScreenProps {
  language: LanguageCode;
  initialMode: 'login' | 'register';
  initialRole: UserRole;
  specializations: Specialization[];
  onBack: () => void;
  onSuccess: (token: string, user: AuthUser) => void;
  onOpenLegal: (page: LegalPageKey) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  language,
  initialMode,
  initialRole,
  specializations,
  onBack,
  onSuccess,
  onOpenLegal,
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>(
    initialRole === 'admin' ? 'login' : initialMode
  );
  const [authMethod, setAuthMethod] = useState<'email' | 'otp' | 'google'>('email');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState('Male');
  const [city, setCity] = useState('Bengaluru');

  // Doctor Registration fields
  const [specializationId, setSpecializationId] = useState(
    specializations[0]?.id || 'spec-gp'
  );
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [consultationFee, setConsultationFee] = useState('599');
  const [bio, setBio] = useState('');
  const [certificateFileName, setCertificateFileName] = useState('');
  const [certificateSummary, setCertificateSummary] = useState('');

  // OTP state
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [otpRequested, setOtpRequested] = useState(false);

  // Forgot Password state
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetHint, setResetHint] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');

  // Admin First-Run Setup
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [adminConfiguredViaEnv, setAdminConfiguredViaEnv] = useState(false);
  const [adminEmailHint, setAdminEmailHint] = useState<string | null>(null);
  const [adminSetupName, setAdminSetupName] = useState('School Project Admin');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (role === 'admin') {
      setMode('login');
      setAuthMethod('email');
      apiRequest<{
        setupRequired: boolean;
        configuredViaEnv: boolean;
        adminEmailHint: string | null;
      }>('/api/auth/admin/status')
        .then((res) => {
          setAdminSetupRequired(res.setupRequired);
          setAdminConfiguredViaEnv(res.configuredViaEnv);
          setAdminEmailHint(res.adminEmailHint);
        })
        .catch(() => {});
    }
    setError(null);
    setNotice(null);
  }, [role]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCertificateFileName(file.name);
    setCertificateSummary(
      `Uploaded ${file.type || 'document'} (${Math.max(1, Math.round(file.size / 1024))} KB)`
    );
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (role === 'admin' && adminSetupRequired) {
        const res = await apiRequest<{ token: string; user: AuthUser }>(
          '/api/auth/admin/setup',
          {
            method: 'POST',
            body: JSON.stringify({
              name: adminSetupName,
              email,
              password,
            }),
          }
        );
        onSuccess(res.token, res.user);
        return;
      }

      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password, role }),
        }
      );
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (role === 'customer') {
        const res = await apiRequest<{ token: string; user: AuthUser }>(
          '/api/auth/register/customer',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              email,
              phone,
              password,
              age: Number(age),
              gender,
              city,
            }),
          }
        );
        onSuccess(res.token, res.user);
      } else if (role === 'doctor') {
        const res = await apiRequest<{ token: string; user: AuthUser }>(
          '/api/auth/register/doctor',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              email,
              phone,
              password,
              specializationId,
              qualifications,
              experienceYears: Number(experienceYears),
              consultationFee: Number(consultationFee),
              bio,
              certificateFileName,
              certificateSummary,
            }),
          }
        );
        onSuccess(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiRequest<{
        simulated: boolean;
        demoOtpCode: string;
        message: string;
      }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: otpPhone, role }),
      });
      setOtpRequested(true);
      setOtpHint(res.demoOtpCode);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/otp/verify',
        {
          method: 'POST',
          body: JSON.stringify({ phone: otpPhone, code: otpCode, role }),
        }
      );
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (resetStep === 'request') {
        const res = await apiRequest<{ demoResetCode: string; message: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({
              email: resetEmail,
              role: role === 'admin' ? 'customer' : role,
            }),
          }
        );
        setResetHint(res.demoResetCode);
        setNotice(res.message);
        setResetStep('confirm');
      } else {
        await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: resetEmail,
            role: role === 'admin' ? 'customer' : role,
            code: resetCode,
            newPassword: resetNewPassword,
          }),
        });
        setShowForgot(false);
        setResetStep('request');
        setResetHint(null);
        setNotice('Password reset successful. Sign in with your new password.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCustomer = () => {
    setRole('customer');
    setMode('login');
    setAuthMethod('email');
    setEmail('aarav.mehta@demohealth.in');
    setPassword('DemoPatient@2026');
    setError(null);
    setNotice('Filled fictional demo Customer account (Aarav Mehta).');
  };

  const fillDemoDoctor = (pending = false) => {
    setRole('doctor');
    setMode('login');
    setAuthMethod('email');
    setEmail(pending ? 'dr.neha.pending@demohealth.in' : 'dr.vikram@demohealth.in');
    setPassword('DemoDoctor@2026');
    setError(null);
    setNotice(
      pending
        ? 'Filled fictional Pending Approval Doctor (Dr. Neha Kapoor).'
        : 'Filled fictional Approved Doctor (Dr. Vikram Patel).'
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#071022] text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 flex flex-col justify-center">
      <div className="max-w-2xl w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="font-display font-bold text-base text-slate-900 dark:text-white">
              AI Health Care
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6 sm:p-8 shadow-sm">
          {/* Role Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 mb-6">
            {(
              [
                { key: 'customer', label: 'Customer', icon: User },
                { key: 'doctor', label: 'Doctor', icon: Stethoscope },
                { key: 'admin', label: 'Admin', icon: ShieldCheck },
              ] as const
            ).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRole(key);
                  setShowForgot(false);
                }}
                className={`flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  role === key
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Login / Register Toggle for Customer & Doctor */}
          {role !== 'admin' && !showForgot && (
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {mode === 'login'
                    ? `${role === 'doctor' ? 'Doctor' : 'Customer'} ${t(language, 'login')}`
                    : `${role === 'doctor' ? 'Doctor' : 'Customer'} ${t(language, 'register')}`}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {role === 'doctor'
                    ? 'New doctor accounts require Admin approval before accepting appointments.'
                    : 'Access doctor discovery, AI Health Chat, and appointment booking.'}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#081226]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-[#13264A] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t(language, 'login')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setAuthMethod('email');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white dark:bg-[#13264A] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t(language, 'register')}
                </button>
              </div>
            </div>
          )}

          {/* Admin Header */}
          {role === 'admin' && (
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {adminSetupRequired
                  ? 'First-Run Administrator Setup'
                  : 'Protected Administrator Console'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {adminSetupRequired
                  ? 'No ADMIN_PASSCODE environment secret is set. Create your project administrator credentials below (one-time setup).'
                  : adminConfiguredViaEnv
                  ? `Sign in using your configured server Admin credentials${adminEmailHint ? ` (${adminEmailHint})` : ''}.`
                  : `Sign in with your claimed Administrator credentials${adminEmailHint ? ` (${adminEmailHint})` : ''}.`}
              </p>
            </div>
          )}

          {/* Error & Notice Banners */}
          {error && (
            <div className="mb-4 p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 p-3.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-200 text-sm">
              {notice}
            </div>
          )}

          {/* Login Methods Tabs (Customer / Doctor Login only) */}
          {role !== 'admin' && mode === 'login' && !showForgot && (
            <div className="grid grid-cols-3 gap-2 mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('email');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  authMethod === 'email'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('otp');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  authMethod === 'otp'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('google');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  authMethod === 'google'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Google</span>
              </button>
            </div>
          )}

          {/* Forgot Password Form */}
          {showForgot ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Reset Password</h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(false);
                    setResetStep('request');
                    setError(null);
                  }}
                  className="text-xs text-sky-500 hover:underline cursor-pointer"
                >
                  Back to login
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Registered Email
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                />
              </div>
              {resetStep === 'confirm' && (
                <>
                  {resetHint && (
                    <p className="text-xs font-mono-num text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                      Simulated Demo Reset Code: {resetHint}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Reset Code
                    </label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="6-digit code"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
              >
                {loading
                  ? 'Processing...'
                  : resetStep === 'request'
                  ? 'Generate Demo Reset Code'
                  : 'Update Password'}
              </button>
            </form>
          ) : role !== 'admin' && mode === 'login' && authMethod === 'google' ? (
            /* Honest Google OAuth Configuration Instructions */
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] space-y-3">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                    Google OAuth Setup Required
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Real Google Sign-In is disabled because external OAuth client credentials are not configured in this demo workspace. We do not simulate fake Google sign-in success.
                  </p>
                </div>
              </div>
              <ol className="text-xs text-slate-600 dark:text-slate-300 list-decimal pl-5 space-y-1.5">
                <li>Create a project in Google Cloud Console (or Supabase Auth &gt; Providers &gt; Google).</li>
                <li>Add your authorized redirect URI matching your hosted app URL.</li>
                <li>Configure <code className="font-mono-num">GOOGLE_CLIENT_ID</code> / Supabase keys in your environment secrets.</li>
              </ol>
              <button
                type="button"
                onClick={() => setAuthMethod('email')}
                className="w-full min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
              >
                Use Email & Password or Demo OTP Instead
              </button>
            </div>
          ) : role !== 'admin' && mode === 'login' && authMethod === 'otp' ? (
            /* Mobile + Simulated Demo OTP */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
                External SMS gateway (Twilio / Supabase Phone Auth) is not configured. Requesting an OTP generates a clearly labeled <strong>Simulated Demo OTP</strong> for testing.
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Registered Mobile Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    placeholder={role === 'doctor' ? '9000010001' : '9810011223'}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRequestOtp}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Send Demo OTP
                  </button>
                </div>
              </div>
              {otpHint && (
                <p className="text-xs font-mono-num text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg p-2.5">
                  Simulated Demo OTP Code: <strong>{otpHint}</strong>
                </p>
              )}
              {otpRequested && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Enter 6-Digit Demo OTP
                  </label>
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}
              {otpRequested && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Verify Demo OTP & Login'}
                </button>
              )}
            </form>
          ) : mode === 'login' || role === 'admin' ? (
            /* Email & Password Login (Customer, Doctor, or Admin Setup/Login) */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {role === 'admin' && adminSetupRequired && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Administrator Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminSetupName}
                    onChange={(e) => setAdminSetupName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === 'admin'
                        ? 'admin@schoolproject.edu'
                        : role === 'doctor'
                        ? 'dr.vikram@demohealth.in'
                        : 'aarav.mehta@demohealth.in'
                    }
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  {role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgot(true);
                        setError(null);
                      }}
                      className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={role === 'admin' && adminSetupRequired ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      role === 'admin' && adminSetupRequired
                        ? 'Choose strong admin password (min 8 chars)'
                        : 'Enter password'
                    }
                    className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {loading
                  ? 'Signing in...'
                  : role === 'admin' && adminSetupRequired
                  ? 'Claim & Create Admin Account'
                  : t(language, 'login')}
              </button>
            </form>
          ) : (
            /* Customer / Doctor Registration Form */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === 'doctor' ? 'Dr. Priya Sen' : 'Your full name'}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create password"
                      className="w-full min-h-[44px] px-3.5 pr-11 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {role === 'customer' ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={110}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Specialization
                      </label>
                      <select
                        value={specializationId}
                        onChange={(e) => setSpecializationId(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                      >
                        {specializations.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Qualifications
                      </label>
                      <input
                        type="text"
                        required
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                        placeholder="MBBS, MD"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Experience (Years)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        Demo Fee (₹)
                      </label>
                      <input
                        type="number"
                        min={100}
                        max={10000}
                        value={consultationFee}
                        onChange={(e) => setConsultationFee(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Professional Bio
                    </label>
                    <textarea
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Brief background on clinical focus and wellness guidance..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Upload Qualification / Certificate (Private Vault — Doctor & Admin Only)
                    </label>
                    <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] cursor-pointer hover:border-sky-500 transition-colors">
                      <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {certificateFileName || 'Choose PDF / Image certificate (optional for demo)'}
                      </span>
                      <FileUp className="w-4 h-4 text-sky-500 shrink-0" />
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
              >
                {loading ? 'Creating account...' : t(language, 'register')}
              </button>
            </form>
          )}

          {/* Non-Admin Sample Demo Quick-Fill Helper */}
          {role !== 'admin' && !showForgot && (
            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
                Quick Demo Accounts (Fictional School Project Data)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={fillDemoCustomer}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] hover:border-sky-500 text-xs font-medium cursor-pointer"
                >
                  Fill Sample Customer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoDoctor(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] hover:border-sky-500 text-xs font-medium cursor-pointer"
                >
                  Fill Approved Doctor
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoDoctor(true)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] hover:border-sky-500 text-xs font-medium cursor-pointer"
                >
                  Fill Pending Doctor
                </button>
              </div>
            </div>
          )}

          {/* Legal Links on Registration / Auth Screen */}
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-sky-500 cursor-pointer"
            >
              {t(language, 'privacyPolicy')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-sky-500 cursor-pointer"
            >
              {t(language, 'termsConditions')}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="hover:text-sky-500 cursor-pointer"
            >
              {t(language, 'medicalDisclaimer')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
