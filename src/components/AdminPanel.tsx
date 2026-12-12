import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarCheck,
  CheckCircle2,
  FileLock2,
  Home,
  Megaphone,
  Plus,
  Settings,
  ShieldBan,
  Stethoscope,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api';
import { DashboardShell } from './DashboardShell';
import { SettingsView } from './SettingsView';
import type { LegalPageKey } from './WelcomeScreen';
import type {
  ActivityLogItem,
  AdminStats,
  Appointment,
  AuthUser,
  ChatbotSettings,
  CustomerProfile,
  DoctorProfile,
  LanguageCode,
  NotificationItem,
  PrivateDocument,
  Review,
  Specialization,
  ThemeMode,
} from '../types';
import { t } from '../i18n/translations';

interface AdminPanelProps {
  user: AuthUser;
  language: LanguageCode;
  theme: ThemeMode;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenLegal: (page: LegalPageKey) => void;
  onRefreshPublicData: () => Promise<void>;
  onLogout: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  user,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onOpenLegal,
  onRefreshPublicData,
  onLogout,
}) => {
  const [tab, setTab] = useState<'dashboard' | 'doctors' | 'customers' | 'appointments' | 'settings'>(
    'dashboard'
  );
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [chatbotSettings, setChatbotSettings] = useState<ChatbotSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filters & Submodals
  const [docFilter, setDocFilter] = useState<'all' | 'pending_approval' | 'approved' | 'rejected'>('all');
  const [inspectDoctor, setInspectDoctor] = useState<DoctorProfile | null>(null);
  const [inspectDocs, setInspectDocs] = useState<PrivateDocument[]>([]);

  // Broadcast notification
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  // New Specialization
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDesc, setNewSpecDesc] = useState('');

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [overview, notifRes] = await Promise.all([
        apiRequest<{
          stats: AdminStats;
          doctors: DoctorProfile[];
          customers: CustomerProfile[];
          appointments: Appointment[];
          specializations: Specialization[];
          reviews: Review[];
          activityLogs: ActivityLogItem[];
          chatbotSettings: ChatbotSettings;
        }>('/api/admin/overview'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      setStats(overview.stats);
      setDoctors(overview.doctors);
      setCustomers(overview.customers);
      setAppointments(overview.appointments);
      setSpecializations(overview.specializations);
      setReviews(overview.reviews);
      setActivityLogs(overview.activityLogs);
      setChatbotSettings(overview.chatbotSettings);
      setNotifications(notifRes.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const handleDoctorApproval = async (
    doctorId: string,
    approvalStatus: 'approved' | 'rejected'
  ) => {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/admin/doctors/${doctorId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      setSuccess(`Doctor status updated to ${approvalStatus}.`);
      await loadAdminOverview();
      await onRefreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update doctor approval.');
    }
  };

  const handleToggleAccountStatus = async (
    userId: string,
    current: 'active' | 'blocked'
  ) => {
    const next = current === 'active' ? 'blocked' : 'active';
    setError(null);
    try {
      await apiRequest(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus: next }),
      });
      setSuccess(`Account marked as ${next}.`);
      await loadAdminOverview();
      await onRefreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.');
    }
  };

  const handleInspectDoctor = async (doc: DoctorProfile) => {
    setInspectDoctor(doc);
    try {
      const res = await apiRequest<{ documents: PrivateDocument[] }>(
        `/api/doctors/${doc.id}/documents`
      );
      setInspectDocs(res.documents);
    } catch {
      setInspectDocs([]);
    }
  };

  const handleAddSpecialization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpecName.trim()) return;
    setError(null);
    try {
      await apiRequest('/api/admin/specializations', {
        method: 'POST',
        body: JSON.stringify({ name: newSpecName, description: newSpecDesc }),
      });
      setNewSpecName('');
      setNewSpecDesc('');
      setSuccess('Added new specialization category.');
      await loadAdminOverview();
      await onRefreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add specialization.');
    }
  };

  const handleToggleSpec = async (spec: Specialization) => {
    await apiRequest(`/api/admin/specializations/${spec.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !spec.active }),
    });
    await loadAdminOverview();
    await onRefreshPublicData();
  };

  const handleAdminAppointmentStatus = async (
    aptId: string,
    status: Appointment['status']
  ) => {
    await apiRequest(`/api/appointments/${aptId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setSuccess(`Appointment ${aptId} updated to ${status}.`);
    await loadAdminOverview();
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({ title: broadcastTitle, message: broadcastMsg }),
      });
      setBroadcastTitle('');
      setBroadcastMsg('');
      setSuccess('Broadcast notification sent to all users.');
      await loadAdminOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Broadcast failed.');
    }
  };

  const handleUpdateChatbotSettings = async (patch: Partial<ChatbotSettings>) => {
    setError(null);
    try {
      const res = await apiRequest<{ settings: ChatbotSettings }>(
        '/api/admin/chatbot-settings',
        {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }
      );
      setChatbotSettings(res.settings);
      setSuccess('Platform chatbot & booking settings updated.');
      await onRefreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Settings update failed.');
    }
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const filteredDoctors = doctors.filter((d) =>
    docFilter === 'all' ? true : d.approvalStatus === docFilter
  );

  const navItems = [
    { key: 'dashboard', label: t(language, 'navAdminDashboard'), icon: Home },
    { key: 'doctors', label: t(language, 'navAdminDoctors'), icon: Stethoscope },
    { key: 'customers', label: t(language, 'navAdminCustomers'), icon: Users },
    { key: 'appointments', label: t(language, 'navAdminAppointments'), icon: CalendarCheck },
    { key: 'settings', label: t(language, 'navAdminSettings'), icon: Settings },
  ];

  return (
    <DashboardShell
      user={user}
      language={language}
      theme={theme}
      navItems={navItems}
      activeTab={tab}
      notifications={notifications}
      onSelectTab={(k) => setTab(k as typeof tab)}
      onToggleLanguage={onToggleLanguage}
      onToggleTheme={onToggleTheme}
      onMarkAllRead={handleMarkAllRead}
      onOpenLegal={onOpenLegal}
      onLogout={onLogout}
    >
      {error && (
        <div className="mb-4 p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-sm">
          {success}
        </div>
      )}

      {loading || !stats ? (
        <div className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] animate-pulse" />
      ) : tab === 'dashboard' ? (
        <div className="space-y-8">
          <div>
            <h1 className="font-display text-2xl font-bold">Administrator Analytics & Control</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Real-time overview of Demo Accounts, Doctor Approvals, Appointments & Platform Activity
            </p>
          </div>

          {/* 6 Required KPI Statistics + Revenue */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Customers</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{stats.totalCustomers}</p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Doctors</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{stats.totalDoctors}</p>
            </div>
            <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/5">
              <p className="text-xs text-amber-600 dark:text-amber-300 font-medium">
                Pending Approvals
              </p>
              <p className="mt-2 text-2xl font-mono-num font-bold text-amber-600 dark:text-amber-300">
                {stats.pendingDoctors}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Appointments</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{stats.totalAppointments}</p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed</p>
              <p className="mt-2 text-2xl font-mono-num font-bold text-emerald-500">
                {stats.confirmedAppointments}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Cancelled</p>
              <p className="mt-2 text-2xl font-mono-num font-bold text-rose-500">
                {stats.cancelledAppointments}
              </p>
            </div>
          </div>

          {/* Analytics Breakdown + Broadcast Notification */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-5 h-5 text-sky-500" />
                <h2 className="font-display font-bold text-base">
                  Reports & Appointment Distribution
                </h2>
              </div>
              <div className="space-y-3 text-xs">
                {[
                  {
                    label: 'Confirmed Appointments',
                    val: stats.confirmedAppointments,
                    color: 'bg-emerald-500',
                  },
                  {
                    label: 'Completed Consultations',
                    val: stats.completedAppointments,
                    color: 'bg-sky-500',
                  },
                  {
                    label: 'Cancelled Appointments',
                    val: stats.cancelledAppointments,
                    color: 'bg-rose-500',
                  },
                  {
                    label: 'Approved Doctors',
                    val: stats.approvedDoctors,
                    color: 'bg-indigo-500',
                  },
                ].map((bar) => {
                  const pct = Math.min(
                    100,
                    Math.round((bar.val / Math.max(1, stats.totalAppointments + stats.totalDoctors)) * 100)
                  );
                  return (
                    <div key={bar.label}>
                      <div className="flex justify-between mb-1">
                        <span>{bar.label}</span>
                        <span className="font-mono-num font-semibold">{bar.val}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full ${bar.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                <p className="pt-2 text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  Simulated UPI Demo Volume: ₹{stats.totalDemoRevenue}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSendBroadcast}
              className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-5 h-5 text-sky-500" />
                <h2 className="font-display font-bold text-base">
                  Send Platform Notification
                </h2>
              </div>
              <input
                type="text"
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
              />
              <textarea
                rows={2}
                required
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Write announcement message for all customers and doctors..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
              />
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
              >
                Send Notification
              </button>
            </form>
          </div>

          {/* Activity Log */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
            <div className="flex items-center gap-2.5 mb-4">
              <Activity className="w-5 h-5 text-sky-500" />
              <h2 className="font-display font-bold text-base">
                Account & Appointment Activity Log
              </h2>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {activityLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sky-600 dark:text-sky-400">
                      {log.action}
                    </span>{' '}
                    · <span className="font-medium">{log.actorName}</span> — {log.details}
                  </div>
                  <span className="font-mono-num text-slate-400 shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'doctors' ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-bold">Doctor Approvals & Management</h1>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'pending_approval', 'approved', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDocFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    docFilter === f
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-[#0D1B35] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-base">{doc.name}</h3>
                    <p className="text-xs text-sky-600 dark:text-sky-400">
                      {doc.specializationName} · {doc.qualifications}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {doc.email} · {doc.experienceYears} yrs · Account: {doc.accountStatus}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize ${
                      doc.approvalStatus === 'approved'
                        ? 'text-emerald-500'
                        : doc.approvalStatus === 'pending_approval'
                        ? 'text-amber-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {doc.approvalStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleInspectDoctor(doc)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileLock2 className="w-3.5 h-3.5 text-sky-500" />
                    <span>Inspect Credentials</span>
                  </button>
                  {doc.approvalStatus !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleDoctorApproval(doc.id, 'approved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {doc.approvalStatus !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => handleDoctorApproval(doc.id, 'rejected')}
                      className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleAccountStatus(doc.userId, doc.accountStatus)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldBan className="w-3.5 h-3.5" />
                    <span>{doc.accountStatus === 'active' ? 'Block' : 'Activate'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Manage Specializations */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4">
            <h2 className="font-display text-lg font-bold">Manage Doctor Specializations</h2>
            <form onSubmit={handleAddSpecialization} className="flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={newSpecName}
                onChange={(e) => setNewSpecName(e.target.value)}
                placeholder="New specialization name"
                className="flex-1 min-w-[200px] min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
              />
              <input
                type="text"
                value={newSpecDesc}
                onChange={(e) => setNewSpecDesc(e.target.value)}
                placeholder="Short description"
                className="flex-1 min-w-[200px] min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </form>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
              {specializations.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleToggleSpec(s)}
                  className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                    s.active
                      ? 'border-sky-500/40 bg-sky-500/5'
                      : 'border-slate-200 dark:border-slate-800 opacity-50'
                  }`}
                >
                  <p className="font-semibold truncate">{s.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {s.active ? 'Active' : 'Disabled'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'customers' ? (
        <div className="space-y-8">
          <h1 className="font-display text-2xl font-bold">Customer Accounts & Reviews</h1>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Email & Phone</th>
                  <th className="py-3 px-4">City / Blood</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-semibold">{c.name}</td>
                    <td className="py-3 px-4">
                      {c.email} · {c.phone}
                    </td>
                    <td className="py-3 px-4">
                      {c.city} · {c.bloodGroup}
                    </td>
                    <td className="py-3 px-4 capitalize font-semibold">{c.accountStatus}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleAccountStatus(c.userId, c.accountStatus)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-500 text-xs font-semibold cursor-pointer"
                      >
                        {c.accountStatus === 'active' ? 'Block / Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3">
            <h2 className="font-display text-lg font-bold">Customer Ratings & Reviews</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {reviews.map((r) => (
                <div key={r.id} className="py-3">
                  <p className="font-semibold">
                    {r.customerName} → {r.doctorName} · {r.rating} ★
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'appointments' ? (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold">All Platform Appointments</h1>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Demo Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {appointments.map((apt) => (
                  <tr key={apt.id}>
                    <td className="py-3 px-4 font-semibold">{apt.customerName}</td>
                    <td className="py-3 px-4">
                      {apt.doctorName} ({apt.doctorSpecialization})
                    </td>
                    <td className="py-3 px-4 font-mono-num">
                      {apt.date} · {apt.timeSlot}
                    </td>
                    <td className="py-3 px-4 font-mono-num">
                      ₹{apt.feeAmount} ({apt.paymentStatus})
                    </td>
                    <td className="py-3 px-4 capitalize font-semibold">{apt.status}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {apt.status !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleAdminAppointmentStatus(apt.id, 'confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleAdminAppointmentStatus(apt.id, 'cancelled')}
                          className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Admin Chatbot Demo Settings + Standard Settings */
        <div className="space-y-8">
          {chatbotSettings && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4 max-w-4xl">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-sky-500" />
                <h2 className="font-display text-lg font-bold">
                  AI Chatbot & Demo Booking Controls
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">Default Chatbot Mode</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Gemini API configured: {chatbotSettings.geminiConfigured ? 'Yes' : 'No'}
                    </p>
                  </div>
                  <select
                    value={chatbotSettings.defaultMode}
                    onChange={(e) =>
                      handleUpdateChatbotSettings({
                        defaultMode: e.target.value as 'demo' | 'ai',
                      })
                    }
                    className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B35] text-xs font-semibold"
                  >
                    <option value="demo">Demo Mode</option>
                    <option value="ai">Real AI Mode</option>
                  </select>
                </div>

                <label className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="font-semibold text-sm">Require Demo UPI Payment</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Confirm appointment only after simulated payment succeeds
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={chatbotSettings.requireDemoPaymentBeforeBooking}
                    onChange={(e) =>
                      handleUpdateChatbotSettings({
                        requireDemoPaymentBeforeBooking: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-600"
                  />
                </label>
              </div>
            </div>
          )}

          <SettingsView
            language={language}
            theme={theme}
            onToggleLanguage={onToggleLanguage}
            onToggleTheme={onToggleTheme}
            onOpenLegal={onOpenLegal}
            onLogout={onLogout}
          />
        </div>
      )}

      {/* Private Credential Inspection Modal */}
      {inspectDoctor && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">{inspectDoctor.name}</h2>
                <p className="text-xs text-sky-500">
                  {inspectDoctor.specializationName} · {inspectDoctor.qualifications}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectDoctor(null)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{inspectDoctor.bio}</p>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <FileLock2 className="w-4 h-4 text-sky-500" />
                <span>Private Uploaded Credentials (Admin Access)</span>
              </p>
              {inspectDocs.length === 0 ? (
                <p className="text-xs text-slate-500">No documents uploaded.</p>
              ) : (
                inspectDocs.map((d) => (
                  <div key={d.id} className="text-xs border-t border-slate-200 dark:border-slate-800 pt-2">
                    <p className="font-semibold">{d.fileName}</p>
                    <p className="text-slate-500">{d.summary}</p>
                    <p className="text-slate-400 mt-0.5">{d.contentPreview}</p>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  handleDoctorApproval(inspectDoctor.id, 'rejected');
                  setInspectDoctor(null);
                }}
                className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDoctorApproval(inspectDoctor.id, 'approved');
                  setInspectDoctor(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                Approve Doctor
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
