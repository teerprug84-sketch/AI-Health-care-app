import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileLock2,
  FileUp,
  Home,
  Phone,
  PhoneIncoming,
  ShieldAlert,
  User,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api';
import { DashboardShell } from './DashboardShell';
import { SettingsView } from './SettingsView';
import type { CallSessionState } from './SimulatedCallModal';
import type { LegalPageKey } from './WelcomeScreen';
import type {
  Appointment,
  AuthUser,
  DoctorProfile,
  LanguageCode,
  NotificationItem,
  PrivateDocument,
  Specialization,
  ThemeMode,
} from '../types';
import { t } from '../i18n/translations';

interface DoctorPanelProps {
  user: AuthUser;
  language: LanguageCode;
  theme: ThemeMode;
  specializations: Specialization[];
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenLegal: (page: LegalPageKey) => void;
  onStartCall: (call: CallSessionState) => void;
  onLogout: () => void;
}

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ALL_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '05:30 PM',
];

export const DoctorPanel: React.FC<DoctorPanelProps> = ({
  user,
  language,
  theme,
  specializations,
  onToggleLanguage,
  onToggleTheme,
  onOpenLegal,
  onStartCall,
  onLogout,
}) => {
  const [tab, setTab] = useState<'dashboard' | 'requests' | 'schedule' | 'patients' | 'profile'>(
    'dashboard'
  );
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [documents, setDocuments] = useState<PrivateDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Editable Profile State
  const [name, setName] = useState('');
  const [specializationId, setSpecializationId] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [consultationFee, setConsultationFee] = useState('599');
  const [bio, setBio] = useState('');
  const [availableDays, setAvailableDays] = useState<string[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  const loadDoctorData = useCallback(async () => {
    setLoading(true);
    try {
      const [docRes, aptRes, notifRes] = await Promise.all([
        apiRequest<{ doctor: DoctorProfile }>('/api/doctor/profile'),
        apiRequest<{ appointments: Appointment[] }>('/api/appointments'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      const d = docRes.doctor;
      setDoctor(d);
      setAppointments(aptRes.appointments);
      setNotifications(notifRes.notifications);
      setName(d.name);
      setSpecializationId(d.specializationId);
      setQualifications(d.qualifications);
      setExperienceYears(String(d.experienceYears));
      setConsultationFee(String(d.consultationFee));
      setBio(d.bio);
      setAvailableDays(d.availableDays);
      setAvailableSlots(d.availableSlots);

      const docsRes = await apiRequest<{ documents: PrivateDocument[] }>(
        `/api/doctors/${d.id}/documents`
      );
      setDocuments(docsRes.documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctorData();
  }, [loadDoctorData]);

  const handleStatusChange = async (
    aptId: string,
    status: 'confirmed' | 'rejected' | 'completed'
  ) => {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/appointments/${aptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setSuccess(`Appointment marked as ${status}.`);
      await loadDoctorData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleSaveProfileAndSchedule = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ doctor: DoctorProfile }>('/api/doctor/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          specializationId,
          qualifications,
          experienceYears: Number(experienceYears),
          consultationFee: Number(consultationFee),
          bio,
          availableDays,
          availableSlots,
        }),
      });
      setDoctor(res.doctor);
      setSuccess('Doctor profile and availability saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    }
  };

  const handleUploadCertificate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !doctor) return;
    setError(null);
    try {
      const res = await apiRequest<{ documents: PrivateDocument[] }>(
        `/api/doctors/${doctor.id}/documents`,
        {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/pdf',
            summary: `Uploaded (${Math.max(1, Math.round(file.size / 1024))} KB)`,
            contentPreview: 'Private medical certificate stored for Doctor and Admin verification.',
          }),
        }
      );
      setDocuments(res.documents);
      setSuccess(`Uploaded private credential "${file.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const pendingRequests = appointments.filter((a) => a.status === 'pending');
  const confirmedApts = appointments.filter((a) => a.status === 'confirmed');
  const historyApts = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'rejected' || a.status === 'cancelled'
  );

  // Deduplicated patients from appointments
  const patientMap = new Map<string, Appointment>();
  appointments.forEach((a) => {
    if (!patientMap.has(a.customerId)) patientMap.set(a.customerId, a);
  });
  const patients = Array.from(patientMap.values());

  const navItems = [
    { key: 'dashboard', label: t(language, 'navDocDashboard'), icon: Home },
    { key: 'requests', label: t(language, 'navDocRequests'), icon: ClipboardList },
    { key: 'schedule', label: t(language, 'navDocSchedule'), icon: Calendar },
    { key: 'patients', label: t(language, 'navDocPatients'), icon: Users },
    { key: 'profile', label: t(language, 'navDocProfile'), icon: User },
  ];

  const isApproved = doctor?.approvalStatus === 'approved';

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
      {/* Approval Gate Banner */}
      {doctor && !isApproved && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3 text-sm text-amber-800 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
          <div>
            <p className="font-semibold">
              Profile Status:{' '}
              {doctor.approvalStatus === 'rejected' ? 'Rejected' : 'Pending Admin Approval'}
            </p>
            <p className="text-xs mt-1">{t(language, 'pendingApprovalBanner')}</p>
          </div>
        </div>
      )}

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

      {loading ? (
        <div className="h-40 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] animate-pulse" />
      ) : tab === 'dashboard' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold">{doctor?.name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {doctor?.specializationName} · {doctor?.qualifications} · {doctor?.clinicRoomId}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartCall({
                  peerName: confirmedApts[0]?.customerName || 'Aarav Mehta',
                  peerSubtitle: 'Demo Patient Consultation',
                  clinicRoomId: doctor?.clinicRoomId || 'Clinic Room #AIHC-101',
                  mode: 'video',
                  phase: 'incoming',
                })
              }
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-xs font-semibold cursor-pointer"
            >
              <PhoneIncoming className="w-4 h-4" />
              <span>{t(language, 'simulateIncomingCall')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Pending Requests</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{pendingRequests.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed Visits</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{confirmedApts.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">
                {appointments.filter((a) => a.status === 'completed').length}
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Approval Status</p>
              <p className="mt-2 text-base font-semibold capitalize">
                {doctor?.approvalStatus.replace('_', ' ')}
              </p>
            </div>
          </div>

          <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
            <h2 className="font-display text-lg font-bold mb-4">
              {t(language, 'upcomingAppointments')}
            </h2>
            {confirmedApts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No confirmed consultations yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {confirmedApts.map((apt) => (
                  <div
                    key={apt.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{apt.customerName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                        {apt.date} · {apt.timeSlot} ({apt.consultationType}) · {apt.symptomsNote}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onStartCall({
                            peerName: apt.customerName,
                            peerSubtitle: `${apt.date} · ${apt.timeSlot}`,
                            clinicRoomId: apt.clinicRoomId,
                            mode: 'audio',
                            phase: 'active',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Audio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onStartCall({
                            peerName: apt.customerName,
                            peerSubtitle: `${apt.date} · ${apt.timeSlot}`,
                            clinicRoomId: apt.clinicRoomId,
                            mode: 'video',
                            phase: 'active',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(apt.id, 'completed')}
                        className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold cursor-pointer"
                      >
                        {t(language, 'complete')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : tab === 'requests' ? (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold">Appointment Requests</h1>
          {pendingRequests.length === 0 ? (
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm text-slate-500 dark:text-slate-400">
              No pending appointment requests right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingRequests.map((apt) => (
                <div
                  key={apt.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3"
                >
                  <div>
                    <h3 className="font-display font-bold text-base">{apt.customerName}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Age {apt.customerAge || '—'} · {apt.customerGender || '—'} · Blood{' '}
                      {apt.customerBloodGroup || '—'}
                    </p>
                  </div>
                  <div className="text-xs space-y-1">
                    <p className="font-mono-num text-sky-600 dark:text-sky-400 font-semibold">
                      {apt.date} · {apt.timeSlot} ({apt.consultationType})
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Notes: {apt.symptomsNote}
                    </p>
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={!isApproved}
                      onClick={() => handleStatusChange(apt.id, 'confirmed')}
                      className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t(language, 'accept')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!isApproved}
                      onClick={() => handleStatusChange(apt.id, 'rejected')}
                      className="flex-1 min-h-[40px] rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{t(language, 'reject')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'schedule' ? (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-5">
            <div>
              <h1 className="font-display text-xl font-bold">Manage Available Days & Timings</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Customers see these slots when booking appointments
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold mb-2">Available Days</p>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const active = availableDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setAvailableDays((prev) =>
                          prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-500 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold mb-2">
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                Available Time Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_SLOTS.map((slot) => {
                  const active = availableSlots.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() =>
                        setAvailableSlots((prev) =>
                          prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
                        )
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-mono-num font-semibold cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-500 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSaveProfileAndSchedule()}
              className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
            >
              Save Availability
            </button>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3">
            <h2 className="font-display text-lg font-bold">
              {t(language, 'appointmentHistory')}
            </h2>
            {historyApts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No completed or past consultations yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {historyApts.map((apt) => (
                  <div key={apt.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-sm">{apt.customerName}</p>
                      <p className="text-slate-500 dark:text-slate-400 font-mono-num">
                        {apt.date} · {apt.timeSlot}
                      </p>
                    </div>
                    <span className="capitalize font-semibold">{apt.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'patients' ? (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold">Appointment Patients</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing only customer details required for appointments assigned to you
          </p>
          {patients.length === 0 ? (
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm text-slate-500">
              No patient appointments assigned yet.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Age / Gender</th>
                    <th className="py-3 px-4">Blood Group</th>
                    <th className="py-3 px-4">Latest Consultation Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {patients.map((p) => (
                    <tr key={p.customerId}>
                      <td className="py-3 px-4 font-semibold">{p.customerName}</td>
                      <td className="py-3 px-4 font-mono-num">
                        {p.customerAge || '—'} · {p.customerGender || '—'}
                      </td>
                      <td className="py-3 px-4">{p.customerBloodGroup || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {p.symptomsNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Doctor Profile, Private Credentials & Settings */
        <div className="space-y-8">
          <form
            onSubmit={handleSaveProfileAndSchedule}
            className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4"
          >
            <h2 className="font-display text-xl font-bold">Professional Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Specialization</label>
                <select
                  value={specializationId}
                  onChange={(e) => setSpecializationId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                >
                  {specializations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Qualifications</label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Experience (Yrs)</label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Demo Fee (₹)</label>
                  <input
                    type="number"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
            >
              {t(language, 'saveChanges')}
            </button>
          </form>

          {/* Private Certificates Vault */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileLock2 className="w-5 h-5 text-sky-500" />
                <div>
                  <h2 className="font-display font-bold text-base">
                    Private Qualifications & Certificates
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Accessible strictly to you and authorized Administrators—never exposed to patients.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer">
                <FileUp className="w-3.5 h-3.5" />
                <span>Upload Certificate</span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handleUploadCertificate}
                  className="sr-only"
                />
              </label>
            </div>

            {documents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No certificates uploaded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {documents.map((doc) => (
                  <div key={doc.id} className="py-3 text-xs">
                    <p className="font-semibold text-sm">{doc.fileName}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {doc.summary} · Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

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
    </DashboardShell>
  );
};
