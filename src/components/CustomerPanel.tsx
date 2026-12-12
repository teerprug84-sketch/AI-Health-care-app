import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  Calendar,
  CalendarCheck,
  Clock,
  Home,
  IndianRupee,
  Phone,
  PhoneIncoming,
  Search,
  Star,
  Stethoscope,
  User,
  Video,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { AiHealthChatbot } from './AiHealthChatbot';
import { SpecializationIcon } from './BrandLogo';
import { DashboardShell } from './DashboardShell';
import { DemoUpiModal } from './DemoUpiModal';
import { SettingsView } from './SettingsView';
import type { CallSessionState } from './SimulatedCallModal';
import type { LegalPageKey } from './WelcomeScreen';
import type {
  Appointment,
  AuthUser,
  ChatbotSettings,
  CustomerProfile,
  DoctorProfile,
  LanguageCode,
  NotificationItem,
  Review,
  Specialization,
  ThemeMode,
} from '../types';
import { t } from '../i18n/translations';

interface CustomerPanelProps {
  user: AuthUser;
  language: LanguageCode;
  theme: ThemeMode;
  specializations: Specialization[];
  chatbotSettings: ChatbotSettings | null;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenLegal: (page: LegalPageKey) => void;
  onStartCall: (call: CallSessionState) => void;
  onLogout: () => void;
}

export const CustomerPanel: React.FC<CustomerPanelProps> = ({
  user,
  language,
  theme,
  specializations,
  chatbotSettings,
  onToggleLanguage,
  onToggleTheme,
  onOpenLegal,
  onStartCall,
  onLogout,
}) => {
  const [tab, setTab] = useState<'home' | 'chat' | 'doctors' | 'appointments' | 'profile'>('home');
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Doctor search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecId, setSelectedSpecId] = useState('all');

  // Booking Modal State
  const [bookingDoctor, setBookingDoctor] = useState<DoctorProfile | null>(null);
  const [bookingDate, setBookingDate] = useState('2026-12-15');
  const [bookingSlot, setBookingSlot] = useState('');
  const [bookedSlotsForDate, setBookedSlotsForDate] = useState<string[]>([]);
  const [consultType, setConsultType] = useState<'video' | 'audio' | 'in_person'>('video');
  const [symptomsNote, setSymptomsNote] = useState('');
  const [showUpiModal, setShowUpiModal] = useState(false);

  // Review Modal State
  const [reviewApt, setReviewApt] = useState<Appointment | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Profile Edit State
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pAge, setPAge] = useState('');
  const [pGender, setPGender] = useState('');
  const [pBlood, setPBlood] = useState('');
  const [pCity, setPCity] = useState('');
  const [pNotes, setPNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, docRes, aptRes, notifRes, revRes] = await Promise.all([
        apiRequest<{ profile: CustomerProfile }>('/api/customer/profile'),
        apiRequest<{ doctors: DoctorProfile[] }>('/api/doctors'),
        apiRequest<{ appointments: Appointment[] }>('/api/appointments'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
        apiRequest<{ reviews: Review[] }>('/api/reviews'),
      ]);
      setProfile(profRes.profile);
      setDoctors(docRes.doctors);
      setAppointments(aptRes.appointments);
      setNotifications(notifRes.notifications);
      setReviews(revRes.reviews);

      setPName(profRes.profile.name);
      setPPhone(profRes.profile.phone);
      setPAge(String(profRes.profile.age));
      setPGender(profRes.profile.gender);
      setPBlood(profRes.profile.bloodGroup);
      setPCity(profRes.profile.city);
      setPNotes(profRes.profile.medicalNotes);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!bookingDoctor || !bookingDate) return;
    apiRequest<{ bookedSlots: string[] }>(
      `/api/doctors/${bookingDoctor.id}/booked-slots?date=${encodeURIComponent(bookingDate)}`
    )
      .then((res) => {
        setBookedSlotsForDate(res.bookedSlots);
        const firstFree = bookingDoctor.availableSlots.find(
          (s) => !res.bookedSlots.includes(s)
        );
        setBookingSlot(firstFree || '');
      })
      .catch(() => {});
  }, [bookingDoctor, bookingDate]);

  const filteredDoctors = doctors.filter((doc) => {
    const matchSpec =
      selectedSpecId === 'all' || doc.specializationId === selectedSpecId;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.specializationName.toLowerCase().includes(q) ||
      doc.qualifications.toLowerCase().includes(q);
    return matchSpec && matchQuery;
  });

  const upcomingApts = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  );
  const historyApts = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'rejected'
  );

  const handleMarkAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const res = await apiRequest<{ profile: CustomerProfile }>('/api/customer/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: pName,
          phone: pPhone,
          age: Number(pAge),
          gender: pGender,
          bloodGroup: pBlood,
          city: pCity,
          medicalNotes: pNotes,
        }),
      });
      setProfile(res.profile);
      setEditProfileOpen(false);
      setBannerSuccess('Profile updated successfully.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not update profile.');
    }
  };

  const submitBookingToServer = async (paymentInfo?: {
    transactionRef: string;
    upiHandle: string;
    status: 'successful';
  }) => {
    if (!bookingDoctor || !bookingSlot) return;
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: bookingDoctor.id,
          date: bookingDate,
          timeSlot: bookingSlot,
          consultationType: consultType,
          symptomsNote,
          paymentStatus: paymentInfo?.status || 'successful',
          transactionRef: paymentInfo?.transactionRef,
          upiHandle: paymentInfo?.upiHandle,
        }),
      });
      setBookingDoctor(null);
      setSymptomsNote('');
      setBannerSuccess('Appointment request submitted! Waiting for doctor confirmation.');
      await loadData();
      setTab('appointments');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Booking failed.');
    }
  };

  const handleCancelAppointment = async (aptId: string) => {
    setBannerError(null);
    try {
      await apiRequest(`/api/appointments/${aptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setBannerSuccess('Appointment cancelled.');
      await loadData();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not cancel appointment.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApt) return;
    setBannerError(null);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: reviewApt.id,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setReviewApt(null);
      setReviewComment('');
      setBannerSuccess('Thank you! Your review has been published.');
      await loadData();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to submit review.');
    }
  };

  const navItems = [
    { key: 'home', label: t(language, 'navHome'), icon: Home },
    { key: 'chat', label: t(language, 'navAiChat'), icon: Bot },
    { key: 'doctors', label: t(language, 'navDoctors'), icon: Stethoscope },
    { key: 'appointments', label: t(language, 'navAppointments'), icon: CalendarCheck },
    { key: 'profile', label: t(language, 'navProfile'), icon: User },
  ];

  const statusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'confirmed':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'pending':
        return 'text-amber-600 dark:text-amber-400';
      case 'completed':
        return 'text-sky-600 dark:text-sky-400';
      default:
        return 'text-rose-600 dark:text-rose-400';
    }
  };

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
      {bannerError && (
        <div className="mb-4 p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm flex items-center justify-between">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {bannerSuccess && (
        <div className="mb-4 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span>{bannerSuccess}</span>
          <button type="button" onClick={() => setBannerSuccess(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] animate-pulse"
            />
          ))}
        </div>
      ) : tab === 'home' ? (
        <div className="space-y-8">
          {/* Welcome Banner */}
          <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-[#0F274D] to-[#0B1933] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <p className="text-xs text-sky-300 font-medium">
                {t(language, 'appName')} · {t(language, 'tagline')}
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
                {language === 'hi'
                  ? `नमस्ते, ${profile?.name || user.name}`
                  : `Welcome back, ${profile?.name || user.name}`}
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-xl">
                {language === 'hi'
                  ? 'विशेषज्ञ डॉक्टर खोजें, अपना अपॉइंटमेंट प्रबंधित करें, या AI स्वास्थ्य सहायक से सामान्य सलाह लें।'
                  : 'Browse 10 medical specialties, book simulated appointments, or ask general wellness questions in the AI Health Assistant.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setTab('chat')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Bot className="w-4 h-4" />
                <span>{t(language, 'navAiChat')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('doctors')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-sky-400/40 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{t(language, 'bookAppointment')}</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(language, 'upcomingAppointments')}
              </p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{upcomingApts.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(language, 'appointmentHistory')}
              </p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{historyApts.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Doctors</p>
              <p className="mt-2 text-2xl font-mono-num font-bold">{doctors.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Blood Group / City</p>
              <p className="mt-2 text-base font-semibold truncate">
                {profile?.bloodGroup || '—'} · {profile?.city || 'India'}
              </p>
            </div>
          </div>

          {/* 10 Specializations Quick Browse */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold">
                {t(language, 'allSpecializations')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedSpecId('all');
                  setTab('doctors');
                }}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                View all doctors →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {specializations
                .filter((s) => s.active)
                .map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      setSelectedSpecId(spec.id);
                      setTab('doctors');
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] hover:border-sky-500/60 transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center mb-2.5">
                      <SpecializationIcon iconName={spec.iconName} className="w-4 h-4" />
                    </div>
                    <p className="font-semibold text-sm truncate">
                      {language === 'hi' ? spec.nameHi : spec.name}
                    </p>
                  </button>
                ))}
            </div>
          </section>

          {/* Upcoming Preview + Incoming Call Demo Trigger */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-lg font-bold">
                {t(language, 'upcomingAppointments')}
              </h2>
              <button
                type="button"
                onClick={() =>
                  onStartCall({
                    peerName: upcomingApts[0]?.doctorName || 'Dr. Vikram Patel',
                    peerSubtitle: upcomingApts[0]?.doctorSpecialization || 'Cardiologist',
                    clinicRoomId: upcomingApts[0]?.clinicRoomId || 'Clinic Room #AIHC-101',
                    mode: 'video',
                    phase: 'incoming',
                  })
                }
                className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-xs font-semibold cursor-pointer"
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                <span>{t(language, 'simulateIncomingCall')}</span>
              </button>
            </div>

            {upcomingApts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No upcoming appointments. Search a doctor to book your next demo consultation.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {upcomingApts.slice(0, 3).map((apt) => (
                  <div
                    key={apt.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">
                        {apt.doctorName} ·{' '}
                        <span className="text-slate-500 dark:text-slate-400 font-normal">
                          {apt.doctorSpecialization}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                        {apt.date} · {apt.timeSlot} ·{' '}
                        <span className={`font-semibold capitalize ${statusColor(apt.status)}`}>
                          {apt.status}
                        </span>
                      </p>
                    </div>
                    {apt.status === 'confirmed' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onStartCall({
                              peerName: apt.doctorName,
                              peerSubtitle: apt.doctorSpecialization,
                              clinicRoomId: apt.clinicRoomId,
                              mode: 'audio',
                              phase: 'active',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5 text-sky-500" />
                          <span>Audio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onStartCall({
                              peerName: apt.doctorName,
                              peerSubtitle: apt.doctorSpecialization,
                              clinicRoomId: apt.clinicRoomId,
                              mode: 'video',
                              phase: 'active',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Video</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : tab === 'chat' ? (
        <AiHealthChatbot
          userId={user.id}
          language={language}
          settings={chatbotSettings}
        />
      ) : tab === 'doctors' ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold">Find a Specialist</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Showing Admin-approved doctors across 10 specializations (Demo Data)
              </p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(language, 'searchDoctorsPlaceholder')}
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Specialization Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedSpecId('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSpecId === 'all'
                  ? 'bg-sky-600 text-white'
                  : 'bg-white dark:bg-[#0D1B35] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t(language, 'allSpecializations')}
            </button>
            {specializations
              .filter((s) => s.active)
              .map((spec) => (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => setSelectedSpecId(spec.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                    selectedSpecId === spec.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-[#0D1B35] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <SpecializationIcon iconName={spec.iconName} className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? spec.nameHi : spec.name}</span>
                </button>
              ))}
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No doctors matched your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      {doc.avatarUrl ? (
                        <img
                          src={doc.avatarUrl}
                          alt={doc.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 flex items-center justify-center font-display font-bold text-lg shrink-0">
                          {doc.name.replace('Dr. ', '').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-base truncate">
                          {doc.name}
                        </h3>
                        <p className="text-xs text-sky-600 dark:text-sky-400 font-medium">
                          {doc.specializationName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {doc.qualifications}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {doc.bio}
                    </p>

                    {/* Unboxed clean metadata */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                      <span>{doc.experienceYears} yrs exp</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {doc.rating || 'New'}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center">
                        <IndianRupee className="w-3 h-3" />
                        {doc.consultationFee}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBookingDoctor(doc);
                      setBookingSlot(doc.availableSlots[0] || '');
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t(language, 'viewProfile')} & {t(language, 'bookAppointment')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'appointments' ? (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold">
            {t(language, 'navAppointments')}
          </h1>

          {/* Upcoming */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              {t(language, 'upcomingAppointments')}
            </h2>
            {upcomingApts.length === 0 ? (
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm text-slate-500 dark:text-slate-400">
                No upcoming appointments.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcomingApts.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-base">{apt.doctorName}</h3>
                        <p className="text-xs text-sky-600 dark:text-sky-400">
                          {apt.doctorSpecialization} · {apt.clinicRoomId}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold capitalize ${statusColor(apt.status)}`}>
                        {apt.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <p className="font-mono-num">
                        {apt.date} · {apt.timeSlot} ({apt.consultationType})
                      </p>
                      <p>Notes: {apt.symptomsNote}</p>
                      <p className="font-mono-num text-slate-500 dark:text-slate-400">
                        Demo Payment: ₹{apt.feeAmount} ({apt.paymentStatus}) · {apt.transactionRef}
                      </p>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2">
                      {apt.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onStartCall({
                                peerName: apt.doctorName,
                                peerSubtitle: apt.doctorSpecialization,
                                clinicRoomId: apt.clinicRoomId,
                                mode: 'video',
                                phase: 'active',
                              })
                            }
                            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>{t(language, 'startVideoCall')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onStartCall({
                                peerName: apt.doctorName,
                                peerSubtitle: apt.doctorSpecialization,
                                clinicRoomId: apt.clinicRoomId,
                                mode: 'audio',
                                phase: 'active',
                              })
                            }
                            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{t(language, 'startAudioCall')}</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(apt.id)}
                        className="px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold cursor-pointer"
                      >
                        {t(language, 'cancel')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* History */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold">
              {t(language, 'appointmentHistory')}
            </h2>
            {historyApts.length === 0 ? (
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] text-sm text-slate-500 dark:text-slate-400">
                No past appointment records yet.
              </div>
            ) : (
              <div className="space-y-3">
                {historyApts.map((apt) => {
                  const alreadyReviewed = reviews.some((r) => r.appointmentId === apt.id);
                  return (
                    <div
                      key={apt.id}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm">
                          {apt.doctorName} · {apt.doctorSpecialization}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                          {apt.date} · {apt.timeSlot} ·{' '}
                          <span className={`capitalize font-semibold ${statusColor(apt.status)}`}>
                            {apt.status}
                          </span>
                        </p>
                      </div>
                      {apt.status === 'completed' && !alreadyReviewed && (
                        <button
                          type="button"
                          onClick={() => setReviewApt(apt)}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          {t(language, 'writeReview')}
                        </button>
                      )}
                      {alreadyReviewed && (
                        <span className="text-xs text-emerald-500 font-medium">
                          Reviewed
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Profile & Settings */
        <div className="space-y-8">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-xl font-bold">{profile?.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {profile?.email} · {profile?.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditProfileOpen((o) => !o)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-xs font-semibold cursor-pointer"
              >
                {editProfileOpen ? 'Close Edit' : t(language, 'editProfile')}
              </button>
            </div>

            {editProfileOpen ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="Full name"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  />
                  <input
                    type="tel"
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="Mobile number"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  />
                  <input
                    type="text"
                    value={pCity}
                    onChange={(e) => setPCity(e.target.value)}
                    placeholder="City"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="number"
                    value={pAge}
                    onChange={(e) => setPAge(e.target.value)}
                    placeholder="Age"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                  />
                  <input
                    type="text"
                    value={pGender}
                    onChange={(e) => setPGender(e.target.value)}
                    placeholder="Gender"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  />
                  <input
                    type="text"
                    value={pBlood}
                    onChange={(e) => setPBlood(e.target.value)}
                    placeholder="Blood group"
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={pNotes}
                  onChange={(e) => setPNotes(e.target.value)}
                  placeholder="Optional demo wellness notes"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {t(language, 'saveChanges')}
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Age</span>
                  <p className="font-mono-num font-semibold mt-0.5">{profile?.age}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Gender</span>
                  <p className="font-semibold mt-0.5">{profile?.gender}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Blood Group</span>
                  <p className="font-semibold mt-0.5">{profile?.bloodGroup}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">City</span>
                  <p className="font-semibold mt-0.5">{profile?.city}</p>
                </div>
              </div>
            )}
          </div>

          <SettingsView
            language={language}
            theme={theme}
            onToggleLanguage={onToggleLanguage}
            onToggleTheme={onToggleTheme}
            onOpenLegal={onOpenLegal}
            onOpenEditProfile={() => setEditProfileOpen(true)}
            onLogout={onLogout}
          />
        </div>
      )}

      {/* Doctor Profile & Appointment Booking Modal */}
      {bookingDoctor && (
        <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6 my-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold">{bookingDoctor.name}</h2>
                <p className="text-xs text-sky-600 dark:text-sky-400 font-medium">
                  {bookingDoctor.specializationName} · {bookingDoctor.qualifications}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {bookingDoctor.experienceYears} years experience · {bookingDoctor.clinicRoomId} (Personal phone private)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                className="p-2 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {bookingDoctor.bio}
            </p>

            {/* Doctor Reviews */}
            {reviews.filter((r) => r.doctorId === bookingDoctor.id).length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold">Recent Patient Reviews</p>
                {reviews
                  .filter((r) => r.doctorId === bookingDoctor.id)
                  .slice(0, 2)
                  .map((r) => (
                    <div key={r.id} className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{r.customerName}</span> ({r.rating}★):{' '}
                      {r.comment}
                    </div>
                  ))}
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    Select Date (Available: {bookingDoctor.availableDays.join(', ')})
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    min="2026-12-10"
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Consultation Mode
                  </label>
                  <select
                    value={consultType}
                    onChange={(e) =>
                      setConsultType(e.target.value as 'video' | 'audio' | 'in_person')
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                  >
                    <option value="video">Demo Video Consultation</option>
                    <option value="audio">Demo Audio Consultation</option>
                    <option value="in_person">Clinic Visit (Demo)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">
                  <Clock className="w-3.5 h-3.5 inline mr-1" />
                  Select Available Time Slot (Double-booking prevented)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {bookingDoctor.availableSlots.map((slot) => {
                    const isBooked = bookedSlotsForDate.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setBookingSlot(slot)}
                        className={`py-2 px-2 rounded-xl border text-xs font-mono-num font-semibold cursor-pointer ${
                          isBooked
                            ? 'opacity-40 cursor-not-allowed bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 line-through'
                            : bookingSlot === slot
                            ? 'bg-sky-600 border-sky-500 text-white'
                            : 'border-slate-200 dark:border-slate-700 hover:border-sky-500'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Reason / Symptoms Note (Demo)
                </label>
                <textarea
                  rows={2}
                  value={symptomsNote}
                  onChange={(e) => setSymptomsNote(e.target.value)}
                  placeholder="Optional reason for appointment..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
                />
              </div>

              <button
                type="button"
                disabled={!bookingSlot}
                onClick={() => {
                  if (chatbotSettings?.requireDemoPaymentBeforeBooking ?? true) {
                    setShowUpiModal(true);
                  } else {
                    submitBookingToServer();
                  }
                }}
                className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
              >
                {(chatbotSettings?.requireDemoPaymentBeforeBooking ?? true)
                  ? `Proceed to Demo UPI Payment · ₹${bookingDoctor.consultationFee}`
                  : `Send Appointment Request`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demo UPI Payment Modal */}
      {showUpiModal && bookingDoctor && (
        <DemoUpiModal
          doctor={bookingDoctor}
          date={bookingDate}
          timeSlot={bookingSlot}
          consultationType={consultType}
          symptomsNote={symptomsNote}
          language={language}
          onClose={() => setShowUpiModal(false)}
          onPaymentSucceeded={(payment) => {
            setShowUpiModal(false);
            submitBookingToServer(payment);
          }}
        />
      )}

      {/* Review Modal */}
      {reviewApt && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B35] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                Review {reviewApt.doctorName}
              </h2>
              <button
                type="button"
                onClick={() => setReviewApt(null)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Rating (1–5)</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`p-2 rounded-xl border cursor-pointer ${
                      reviewRating >= star
                        ? 'border-amber-400 bg-amber-500/15 text-amber-500'
                        : 'border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your consultation feedback..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081226] text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
};
