export type UserRole = 'customer' | 'doctor' | 'admin';
export type AccountStatus = 'active' | 'blocked';
export type DoctorApprovalStatus = 'pending_approval' | 'approved' | 'rejected';
export type AppointmentStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';
export type PaymentStatus = 'pending' | 'successful' | 'failed';
export type LanguageCode = 'en' | 'hi';
export type ThemeMode = 'dark' | 'light';

export interface Specialization {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  iconName: string;
  active: boolean;
}

export interface PrivateDocument {
  id: string;
  fileName: string;
  mimeType: string;
  uploadedAt: string;
  summary: string;
  contentPreview: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  specializationId: string;
  specializationName: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  bio: string;
  clinicRoomId: string;
  avatarUrl?: string;
  availableDays: string[];
  availableSlots: string[];
  approvalStatus: DoctorApprovalStatus;
  accountStatus: AccountStatus;
  rating: number;
  reviewCount: number;
  isDemoData: boolean;
  documents?: PrivateDocument[];
}

export interface CustomerProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  bloodGroup: string;
  city: string;
  medicalNotes: string;
  accountStatus: AccountStatus;
  isDemoData: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
  accountStatus: AccountStatus;
  doctorId?: string;
  customerId?: string;
  approvalStatus?: DoctorApprovalStatus;
}

export interface Appointment {
  id: string;
  customerId: string;
  customerName: string;
  customerAge?: number;
  customerGender?: string;
  customerBloodGroup?: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  clinicRoomId: string;
  date: string;
  timeSlot: string;
  consultationType: 'video' | 'audio' | 'in_person';
  symptomsNote: string;
  status: AppointmentStatus;
  feeAmount: number;
  paymentStatus: PaymentStatus;
  transactionRef?: string;
  paidAt?: string;
  createdAt: string;
  isDemoData: boolean;
}

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  customerId: string;
  customerName: string;
  doctorName: string;
  amount: number;
  upiHandle: string;
  status: PaymentStatus;
  transactionRef: string;
  createdAt: string;
  isDemoData: boolean;
}

export interface Review {
  id: string;
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isDemoData: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  titleHi: string;
  message: string;
  messageHi: string;
  category: 'booking' | 'confirmation' | 'decision' | 'reminder' | 'payment' | 'approval' | 'system';
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  mode: 'demo' | 'ai';
  language: LanguageCode;
  timestamp: string;
}

export interface ChatbotSettings {
  defaultMode: 'demo' | 'ai';
  enableVoiceFeatures: boolean;
  safetyBannerText: string;
  safetyBannerTextHi: string;
  requireDemoPaymentBeforeBooking: boolean;
  geminiConfigured: boolean;
}

export interface ActivityLogItem {
  id: string;
  actorRole: UserRole | 'system';
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface AdminStats {
  totalCustomers: number;
  totalDoctors: number;
  approvedDoctors: number;
  pendingDoctors: number;
  totalAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  completedAppointments: number;
  totalDemoRevenue: number;
}
