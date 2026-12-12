import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  createInitialStoreData,
  hashPassword,
  verifyPassword,
} from './server/demoData.ts';
import type { StoreData, StoredUser } from './server/demoData.ts';
import { generateDemoHealthReply } from './server/chatbotDemo.ts';
import type {
  Appointment,
  AuthUser,
  LanguageCode,
  NotificationItem,
  PaymentRecord,
  PrivateDocument,
  Review,
  UserRole,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const rawGeminiKey = (process.env.GEMINI_API_KEY || '').trim();
const geminiConfigured =
  rawGeminiKey.length > 0 && rawGeminiKey !== 'MY_GEMINI_API_KEY';

const ai = geminiConfigured
  ? new GoogleGenAI({
      apiKey: rawGeminiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const supabaseConfigured = Boolean(
  (process.env.SUPABASE_URL || '').trim() &&
    (process.env.SUPABASE_ANON_KEY || '').trim()
);

function loadStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as StoreData;
      parsed.chatbotSettings.geminiConfigured = geminiConfigured;
      return parsed;
    }
  } catch (err) {
    console.warn('Could not read store.json, initializing fresh demo store:', err);
  }
  const initial = createInitialStoreData(geminiConfigured);
  saveStore(initial);
  return initial;
}

function saveStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

const store: StoreData = loadStore();

// Ephemeral in-memory OTP & password reset tokens (never logged or persisted in plain text)
const pendingOtps = new Map<string, { code: string; role: 'customer' | 'doctor'; expiresAt: number }>();
const pendingResets = new Map<string, { code: string; email: string; role: 'customer' | 'doctor'; expiresAt: number }>();

interface TokenPayload {
  sub: string;
  role: UserRole;
  email: string;
  name: string;
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: AuthUser;
}

function resolveAuthUser(payload: TokenPayload): AuthUser | null {
  if (payload.role === 'admin') {
    const envEmail = (process.env.ADMIN_EMAIL || 'admin@aihealthcare.local').toLowerCase();
    const claimedEmail = store.adminCredential?.email.toLowerCase();
    if (
      payload.email.toLowerCase() === envEmail ||
      (claimedEmail && payload.email.toLowerCase() === claimedEmail)
    ) {
      return {
        id: 'usr-admin',
        role: 'admin',
        name: store.adminCredential?.name || 'System Administrator',
        email: payload.email,
        accountStatus: 'active',
      };
    }
    return null;
  }

  const user = store.users.find((u) => u.id === payload.sub && u.role === payload.role);
  if (!user) return null;

  if (user.role === 'doctor') {
    const doc = store.doctors.find((d) => d.userId === user.id);
    return {
      id: user.id,
      role: 'doctor',
      name: user.name,
      email: user.email,
      phone: user.phone,
      accountStatus: user.accountStatus,
      doctorId: doc?.id,
      approvalStatus: doc?.approvalStatus,
    };
  }

  const cust = store.customers.find((c) => c.userId === user.id);
  return {
    id: user.id,
    role: 'customer',
    name: user.name,
    email: user.email,
    phone: user.phone,
    accountStatus: user.accountStatus,
    customerId: cust?.id,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  const resolved = resolveAuthUser(payload);
  if (!resolved) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  if (resolved.accountStatus === 'blocked') {
    res.status(403).json({ error: 'Account is blocked or deactivated by Administrator' });
    return;
  }
  req.auth = resolved;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      res.status(403).json({ error: 'Access denied for your role' });
      return;
    }
    next();
  };
}

function addNotification(item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>): void {
  store.notifications.unshift({
    ...item,
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function addActivity(
  actorRole: UserRole | 'system',
  actorName: string,
  action: string,
  details: string
): void {
  store.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actorRole,
    actorName,
    action,
    details,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 120) {
    store.activityLogs = store.activityLogs.slice(0, 120);
  }
}

function sanitizeDoctorForPublic(doc: (typeof store.doctors)[number]) {
  const { documents: _privateDocs, ...rest } = doc;
  return rest;
}

function issueAuthResponse(user: AuthUser) {
  const token = signToken({
    sub: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  });
  return { token, user };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Health & Config Status (never reveals secret values)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured,
      supabaseConfigured,
      authProviders: {
        emailPassword: true,
        otpSmsConfigured: false,
        googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
      },
    });
  });

  // Public Specializations & Approved Doctors
  app.get('/api/specializations', (_req, res) => {
    res.json({ specializations: store.specializations });
  });

  app.get('/api/doctors', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const specId = String(req.query.specializationId || '').trim();
    const list = store.doctors
      .filter((d) => d.approvalStatus === 'approved' && d.accountStatus === 'active')
      .filter((d) => !specId || specId === 'all' || d.specializationId === specId)
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.specializationName.toLowerCase().includes(q) ||
          d.qualifications.toLowerCase().includes(q)
      )
      .map(sanitizeDoctorForPublic);
    res.json({ doctors: list });
  });

  app.get('/api/doctors/:id/booked-slots', (req, res) => {
    const { id } = req.params;
    const date = String(req.query.date || '');
    const bookedSlots = store.appointments
      .filter(
        (a) =>
          a.doctorId === id &&
          a.date === date &&
          (a.status === 'pending' || a.status === 'confirmed')
      )
      .map((a) => a.timeSlot);
    res.json({ bookedSlots });
  });

  app.get('/api/reviews', (req, res) => {
    const doctorId = String(req.query.doctorId || '');
    const list = doctorId
      ? store.reviews.filter((r) => r.doctorId === doctorId)
      : store.reviews;
    res.json({ reviews: list });
  });

  app.get('/api/chatbot/settings', (_req, res) => {
    res.json({ settings: { ...store.chatbotSettings, geminiConfigured } });
  });

  // Admin First-Run Status & Secure Setup
  app.get('/api/auth/admin/status', (_req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const setupRequired = envPass.length === 0 && !store.adminCredential;
    res.json({
      setupRequired,
      configuredViaEnv: envPass.length > 0,
      adminEmailHint: envPass.length > 0
        ? (process.env.ADMIN_EMAIL || 'admin@aihealthcare.local')
        : store.adminCredential?.email || null,
    });
  });

  app.post('/api/auth/admin/setup', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass.length > 0) {
      res.status(409).json({ error: 'Admin access is configured via environment secret.' });
      return;
    }
    if (store.adminCredential) {
      res.status(409).json({ error: 'Admin account has already been claimed.' });
      return;
    }
    const name = String(req.body?.name || 'Project Administrator').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    store.adminCredential = {
      name,
      email,
      passwordHash: hash,
      passwordSalt: salt,
      claimedAt: new Date().toISOString(),
    };
    addActivity('admin', name, 'ADMIN_ACCOUNT_CLAIMED', `Admin credential configured for ${email}.`);
    saveStore(store);

    const authUser: AuthUser = {
      id: 'usr-admin',
      role: 'admin',
      name,
      email,
      accountStatus: 'active',
    };
    res.status(201).json(issueAuthResponse(authUser));
  });

  // Customer Registration
  app.post('/api/auth/register/customer', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');
    const age = Number(req.body?.age || 25);
    const gender = String(req.body?.gender || 'Prefer not to say').trim();
    const city = String(req.body?.city || 'India').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10+ digit mobile number.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const userId = `usr-cust-${crypto.randomUUID().slice(0, 8)}`;
    const customerId = `cust-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newUser: StoredUser = {
      id: userId,
      role: 'customer',
      name,
      email,
      phone,
      passwordHash: hash,
      passwordSalt: salt,
      accountStatus: 'active',
      isDemoData: false,
      createdAt: now,
    };

    store.users.push(newUser);
    store.customers.push({
      id: customerId,
      userId,
      name,
      email,
      phone,
      age: Number.isFinite(age) && age > 0 && age < 120 ? age : 25,
      gender,
      bloodGroup: 'Not Set',
      city,
      medicalNotes: '',
      accountStatus: 'active',
      isDemoData: false,
      createdAt: now,
    });

    addNotification({
      userId,
      title: 'Welcome to AI Health Care',
      titleHi: 'AI Health Care में आपका स्वागत है',
      message: 'Your patient account is ready. Explore specialists or chat with our AI Health Assistant.',
      messageHi: 'आपका मरीज़ खाता तैयार है। विशेषज्ञ डॉक्टर खोजें या AI स्वास्थ्य सहायक से बात करें।',
      category: 'system',
    });
    addActivity('customer', name, 'CUSTOMER_REGISTERED', `New patient registered (${email}).`);
    saveStore(store);

    res.status(201).json(
      issueAuthResponse({
        id: userId,
        role: 'customer',
        name,
        email,
        phone,
        accountStatus: 'active',
        customerId,
      })
    );
  });

  // Doctor Registration (Pending Admin Approval)
  app.post('/api/auth/register/doctor', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');
    const specializationId = String(req.body?.specializationId || 'spec-gp');
    const qualifications = String(req.body?.qualifications || '').trim();
    const experienceYears = Number(req.body?.experienceYears || 1);
    const consultationFee = Number(req.body?.consultationFee || 500);
    const bio = String(req.body?.bio || '').trim();
    const certName = String(req.body?.certificateFileName || '').trim();
    const certSummary = String(req.body?.certificateSummary || '').trim();

    if (name.length < 3) {
      res.status(400).json({ error: 'Doctor full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid professional email address.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (qualifications.length < 2) {
      res.status(400).json({ error: 'Please specify medical qualifications (e.g., MBBS, MD).' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const spec =
      store.specializations.find((s) => s.id === specializationId) ||
      store.specializations[0];
    const { hash, salt } = hashPassword(password);
    const userId = `usr-doc-${crypto.randomUUID().slice(0, 8)}`;
    const doctorId = `doc-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const documents: PrivateDocument[] = certName
      ? [
          {
            id: `docfile-${crypto.randomUUID().slice(0, 8)}`,
            fileName: certName,
            mimeType: 'application/pdf',
            uploadedAt: now,
            summary: certSummary || 'Uploaded qualification document',
            contentPreview: 'Private verification file accessible only to Doctor & Admin.',
          },
        ]
      : [];

    store.users.push({
      id: userId,
      role: 'doctor',
      name,
      email,
      phone,
      passwordHash: hash,
      passwordSalt: salt,
      accountStatus: 'active',
      isDemoData: false,
      createdAt: now,
    });

    store.doctors.push({
      id: doctorId,
      userId,
      name,
      email,
      specializationId: spec.id,
      specializationName: spec.name,
      qualifications,
      experienceYears: Math.max(0, Math.min(60, experienceYears || 1)),
      consultationFee: Math.max(100, Math.min(10000, consultationFee || 500)),
      bio: bio || `${spec.name} specialist providing patient-centered consultations.`,
      clinicRoomId: `Clinic Room #AIHC-${Math.floor(200 + Math.random() * 799)}`,
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      availableSlots: ['10:00 AM', '11:30 AM', '03:00 PM', '05:00 PM'],
      approvalStatus: 'pending_approval',
      accountStatus: 'active',
      rating: 0,
      reviewCount: 0,
      isDemoData: false,
      documents,
    });

    addNotification({
      userId,
      title: 'Registration Received — Pending Admin Approval',
      titleHi: 'पंजीकरण प्राप्त — एडमिन स्वीकृति लंबित',
      message: 'Your doctor profile and credentials are queued for Admin verification.',
      messageHi: 'आपकी डॉक्टर प्रोफ़ाइल और प्रमाणपत्र एडमिन सत्यापन के लिए भेजे गए हैं।',
      category: 'approval',
    });
    addActivity(
      'doctor',
      name,
      'DOCTOR_REGISTERED',
      `New ${spec.name} registration awaiting Admin approval.`
    );
    saveStore(store);

    res.status(201).json(
      issueAuthResponse({
        id: userId,
        role: 'doctor',
        name,
        email,
        phone,
        accountStatus: 'active',
        doctorId,
        approvalStatus: 'pending_approval',
      })
    );
  });

  // Email + Password Login (Role-separated)
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = String(req.body?.role || '') as UserRole;

    if (!['customer', 'doctor', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid role selected.' });
      return;
    }
    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    if (role === 'admin') {
      const envPass = (process.env.ADMIN_PASSCODE || '').trim();
      const envEmail = (process.env.ADMIN_EMAIL || 'admin@aihealthcare.local').toLowerCase();
      if (envPass.length > 0) {
        if (email !== envEmail || password !== envPass) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
        const authUser: AuthUser = {
          id: 'usr-admin',
          role: 'admin',
          name: 'System Administrator',
          email,
          accountStatus: 'active',
        };
        addActivity('admin', authUser.name, 'ADMIN_LOGIN', 'Administrator signed in.');
        saveStore(store);
        res.json(issueAuthResponse(authUser));
        return;
      }

      if (!store.adminCredential) {
        res.status(403).json({
          error: 'Administrator account is not set up yet. Complete First-Run Admin Setup.',
        });
        return;
      }

      if (
        email !== store.adminCredential.email.toLowerCase() ||
        !verifyPassword(
          password,
          store.adminCredential.passwordHash,
          store.adminCredential.passwordSalt
        )
      ) {
        res.status(401).json({ error: 'Invalid administrator email or password.' });
        return;
      }

      const authUser: AuthUser = {
        id: 'usr-admin',
        role: 'admin',
        name: store.adminCredential.name,
        email: store.adminCredential.email,
        accountStatus: 'active',
      };
      addActivity('admin', authUser.name, 'ADMIN_LOGIN', 'Administrator signed in.');
      saveStore(store);
      res.json(issueAuthResponse(authUser));
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.role !== role) {
      res.status(403).json({
        error: `This email belongs to a ${user.role} account. Please sign in through the ${user.role} portal.`,
      });
      return;
    }
    if (user.accountStatus === 'blocked') {
      res.status(403).json({ error: 'This account has been deactivated by an Administrator.' });
      return;
    }
    if (!verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const authUser: AuthUser =
      user.role === 'doctor'
        ? (() => {
            const doc = store.doctors.find((d) => d.userId === user.id);
            return {
              id: user.id,
              role: 'doctor',
              name: user.name,
              email: user.email,
              phone: user.phone,
              accountStatus: user.accountStatus,
              doctorId: doc?.id,
              approvalStatus: doc?.approvalStatus,
            };
          })()
        : (() => {
            const cust = store.customers.find((c) => c.userId === user.id);
            return {
              id: user.id,
              role: 'customer',
              name: user.name,
              email: user.email,
              phone: user.phone,
              accountStatus: user.accountStatus,
              customerId: cust?.id,
            };
          })();

    res.json(issueAuthResponse(authUser));
  });

  // Simulated Mobile OTP (Honest Demo Mode when external SMS gateway isn't configured)
  app.post('/api/auth/otp/request', (req, res) => {
    const phone = String(req.body?.phone || '').trim();
    const role = String(req.body?.role || 'customer') as 'customer' | 'doctor';
    if (!['customer', 'doctor'].includes(role)) {
      res.status(400).json({ error: 'OTP login is only available for Customer or Doctor roles.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid mobile number (at least 10 digits).' });
      return;
    }
    const cleanTarget = phone.replace(/\D/g, '').slice(-10);
    const matchingUser = store.users.find(
      (u) => u.role === role && u.phone.replace(/\D/g, '').slice(-10) === cleanTarget
    );
    if (!matchingUser) {
      res.status(404).json({
        error: `No ${role} account registered with this mobile number. Try registering first or use sample number 9810011223 (Customer) / 9000010001 (Doctor).`,
      });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingOtps.set(`${role}:${cleanTarget}`, {
      code,
      role,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    res.json({
      simulated: true,
      demoOtpCode: code,
      message:
        'External SMS gateway (Twilio / Supabase Phone Auth) is not configured. Generated a simulated Demo OTP for school presentation.',
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const phone = String(req.body?.phone || '').trim();
    const code = String(req.body?.code || '').trim();
    const role = String(req.body?.role || 'customer') as 'customer' | 'doctor';
    const cleanTarget = phone.replace(/\D/g, '').slice(-10);
    const key = `${role}:${cleanTarget}`;
    const record = pendingOtps.get(key);
    if (!record || Date.now() > record.expiresAt || record.code !== code) {
      res.status(401).json({ error: 'Invalid or expired Demo OTP code.' });
      return;
    }
    pendingOtps.delete(key);

    const user = store.users.find(
      (u) => u.role === role && u.phone.replace(/\D/g, '').slice(-10) === cleanTarget
    );
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.accountStatus === 'blocked') {
      res.status(403).json({ error: 'This account is blocked by an Administrator.' });
      return;
    }

    const authUser: AuthUser =
      user.role === 'doctor'
        ? (() => {
            const doc = store.doctors.find((d) => d.userId === user.id);
            return {
              id: user.id,
              role: 'doctor',
              name: user.name,
              email: user.email,
              phone: user.phone,
              accountStatus: user.accountStatus,
              doctorId: doc?.id,
              approvalStatus: doc?.approvalStatus,
            };
          })()
        : (() => {
            const cust = store.customers.find((c) => c.userId === user.id);
            return {
              id: user.id,
              role: 'customer',
              name: user.name,
              email: user.email,
              phone: user.phone,
              accountStatus: user.accountStatus,
              customerId: cust?.id,
            };
          })();

    res.json(issueAuthResponse(authUser));
  });

  // Forgot Password & Reset (Simulated Email Token when SMTP not configured)
  app.post('/api/auth/forgot-password', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = String(req.body?.role || 'customer') as 'customer' | 'doctor';
    if (!isValidEmail(email) || !['customer', 'doctor'].includes(role)) {
      res.status(400).json({ error: 'Enter a valid Customer or Doctor email address.' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email && u.role === role);
    if (!user) {
      res.status(404).json({ error: `No ${role} account found for this email.` });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingResets.set(`${role}:${email}`, {
      code,
      email,
      role,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
    res.json({
      simulated: true,
      demoResetCode: code,
      message:
        'SMTP email service is not configured. Use this Demo Reset Code to set a new password.',
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = String(req.body?.role || 'customer') as 'customer' | 'doctor';
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const key = `${role}:${email}`;
    const entry = pendingResets.get(key);
    if (!entry || Date.now() > entry.expiresAt || entry.code !== code) {
      res.status(401).json({ error: 'Invalid or expired reset code.' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email && u.role === role);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    pendingResets.delete(key);
    saveStore(store);
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // Authenticated Current Session & Change Password
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.auth });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    if (auth.role === 'admin') {
      if ((process.env.ADMIN_PASSCODE || '').trim().length > 0) {
        res.status(400).json({
          error: 'Admin passcode is managed via server environment variables.',
        });
        return;
      }
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');
      if (newPassword.length < 8) {
        res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
        return;
      }
      if (
        !store.adminCredential ||
        !verifyPassword(
          currentPassword,
          store.adminCredential.passwordHash,
          store.adminCredential.passwordSalt
        )
      ) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
      const { hash, salt } = hashPassword(newPassword);
      store.adminCredential.passwordHash = hash;
      store.adminCredential.passwordSalt = salt;
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    const user = store.users.find((u) => u.id === auth.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    saveStore(store);
    res.json({ ok: true });
  });

  // Customer Profile Routes
  app.get('/api/customer/profile', requireAuth, requireRole('customer'), (req: AuthedRequest, res) => {
    const profile = store.customers.find((c) => c.userId === req.auth!.id);
    if (!profile) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    res.json({ profile });
  });

  app.patch('/api/customer/profile', requireAuth, requireRole('customer'), (req: AuthedRequest, res) => {
    const profile = store.customers.find((c) => c.userId === req.auth!.id);
    const user = store.users.find((u) => u.id === req.auth!.id);
    if (!profile || !user) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    const name = String(req.body?.name ?? profile.name).trim();
    const phone = String(req.body?.phone ?? profile.phone).trim();
    const age = Number(req.body?.age ?? profile.age);
    const gender = String(req.body?.gender ?? profile.gender).trim();
    const bloodGroup = String(req.body?.bloodGroup ?? profile.bloodGroup).trim();
    const city = String(req.body?.city ?? profile.city).trim();
    const medicalNotes = String(req.body?.medicalNotes ?? profile.medicalNotes).trim();

    if (name.length < 2 || !isValidPhone(phone)) {
      res.status(400).json({ error: 'Valid name and phone number are required.' });
      return;
    }
    profile.name = name;
    profile.phone = phone;
    profile.age = Number.isFinite(age) && age > 0 && age < 120 ? age : profile.age;
    profile.gender = gender;
    profile.bloodGroup = bloodGroup;
    profile.city = city;
    profile.medicalNotes = medicalNotes;
    user.name = name;
    user.phone = phone;
    saveStore(store);
    res.json({ profile });
  });

  // Doctor Profile & Private Documents Routes
  app.get('/api/doctor/profile', requireAuth, requireRole('doctor'), (req: AuthedRequest, res) => {
    const doc = store.doctors.find((d) => d.userId === req.auth!.id);
    if (!doc) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }
    res.json({ doctor: doc });
  });

  app.patch('/api/doctor/profile', requireAuth, requireRole('doctor'), (req: AuthedRequest, res) => {
    const doc = store.doctors.find((d) => d.userId === req.auth!.id);
    const user = store.users.find((u) => u.id === req.auth!.id);
    if (!doc || !user) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }
    const name = String(req.body?.name ?? doc.name).trim();
    const qualifications = String(req.body?.qualifications ?? doc.qualifications).trim();
    const bio = String(req.body?.bio ?? doc.bio).trim();
    const experienceYears = Number(req.body?.experienceYears ?? doc.experienceYears);
    const consultationFee = Number(req.body?.consultationFee ?? doc.consultationFee);
    const specializationId = String(req.body?.specializationId ?? doc.specializationId);
    const availableDays = Array.isArray(req.body?.availableDays)
      ? req.body.availableDays.map(String)
      : doc.availableDays;
    const availableSlots = Array.isArray(req.body?.availableSlots)
      ? req.body.availableSlots.map(String)
      : doc.availableSlots;

    const spec = store.specializations.find((s) => s.id === specializationId);
    if (spec) {
      doc.specializationId = spec.id;
      doc.specializationName = spec.name;
    }
    doc.name = name || doc.name;
    doc.qualifications = qualifications || doc.qualifications;
    doc.bio = bio;
    doc.experienceYears = Math.max(0, Math.min(60, experienceYears || 0));
    doc.consultationFee = Math.max(100, Math.min(10000, consultationFee || 500));
    doc.availableDays = availableDays;
    doc.availableSlots = availableSlots;
    user.name = doc.name;
    saveStore(store);
    res.json({ doctor: doc });
  });

  // Private Document Vault (strictly Doctor owner or Admin only)
  app.get('/api/doctors/:id/documents', requireAuth, (req: AuthedRequest, res) => {
    const doc = store.doctors.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    const isAdmin = req.auth!.role === 'admin';
    const isOwnerDoctor = req.auth!.role === 'doctor' && req.auth!.doctorId === doc.id;
    if (!isAdmin && !isOwnerDoctor) {
      res.status(403).json({ error: 'Private credentials are restricted to the doctor and administrator.' });
      return;
    }
    res.json({ documents: doc.documents || [] });
  });

  app.post('/api/doctors/:id/documents', requireAuth, (req: AuthedRequest, res) => {
    const doc = store.doctors.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    const isOwnerDoctor = req.auth!.role === 'doctor' && req.auth!.doctorId === doc.id;
    if (!isOwnerDoctor) {
      res.status(403).json({ error: 'Only the profile owner can upload credentials.' });
      return;
    }
    const fileName = String(req.body?.fileName || '').trim();
    const mimeType = String(req.body?.mimeType || 'application/pdf').trim();
    const summary = String(req.body?.summary || 'Uploaded Medical Credential').trim();
    const contentPreview = String(req.body?.contentPreview || 'Private verification file').trim();

    if (!fileName) {
      res.status(400).json({ error: 'File name is required.' });
      return;
    }
    const docEntry: PrivateDocument = {
      id: `docfile-${crypto.randomUUID().slice(0, 8)}`,
      fileName,
      mimeType,
      uploadedAt: new Date().toISOString(),
      summary,
      contentPreview: contentPreview.slice(0, 500),
    };
    doc.documents = doc.documents || [];
    doc.documents.unshift(docEntry);
    saveStore(store);
    res.status(201).json({ document: docEntry, documents: doc.documents });
  });

  // Appointments Routes (Strict RBAC + Double-Booking Prevention)
  app.get('/api/appointments', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    if (auth.role === 'customer') {
      const list = store.appointments.filter((a) => a.customerId === auth.customerId);
      res.json({ appointments: list });
      return;
    }
    if (auth.role === 'doctor') {
      const list = store.appointments.filter((a) => a.doctorId === auth.doctorId);
      res.json({ appointments: list });
      return;
    }
    res.json({ appointments: store.appointments });
  });

  app.post('/api/appointments', requireAuth, requireRole('customer'), (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const customer = store.customers.find((c) => c.id === auth.customerId);
    if (!customer) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }

    const doctorId = String(req.body?.doctorId || '');
    const date = String(req.body?.date || '').trim();
    const timeSlot = String(req.body?.timeSlot || '').trim();
    const consultationType = (req.body?.consultationType || 'video') as 'video' | 'audio' | 'in_person';
    const symptomsNote = String(req.body?.symptomsNote || '').trim();
    const paymentStatus = (req.body?.paymentStatus || 'successful') as 'pending' | 'successful' | 'failed';
    const transactionRef = String(req.body?.transactionRef || '').trim();
    const upiHandle = String(req.body?.upiHandle || 'demo@upi').trim();

    const doctor = store.doctors.find((d) => d.id === doctorId);
    if (!doctor || doctor.approvalStatus !== 'approved' || doctor.accountStatus !== 'active') {
      res.status(404).json({ error: 'Selected doctor is not active or approved.' });
      return;
    }
    if (!date || !timeSlot) {
      res.status(400).json({ error: 'Appointment date and time slot are required.' });
      return;
    }
    if (store.chatbotSettings.requireDemoPaymentBeforeBooking && paymentStatus !== 'successful') {
      res.status(402).json({
        error: 'Simulated Demo UPI Payment must succeed before booking can be confirmed.',
      });
      return;
    }

    // Prevent double booking
    const conflict = store.appointments.some(
      (a) =>
        a.doctorId === doctor.id &&
        a.date === date &&
        a.timeSlot === timeSlot &&
        (a.status === 'pending' || a.status === 'confirmed')
    );
    if (conflict) {
      res.status(409).json({
        error: 'This time slot is already booked for this doctor. Please select another slot.',
      });
      return;
    }

    const now = new Date().toISOString();
    const aptId = `apt-${crypto.randomUUID().slice(0, 8)}`;
    const txRef = transactionRef || `TXN-AIHC-${Math.floor(100000 + Math.random() * 899999)}`;

    const appointment: Appointment = {
      id: aptId,
      customerId: customer.id,
      customerName: customer.name,
      customerAge: customer.age,
      customerGender: customer.gender,
      customerBloodGroup: customer.bloodGroup,
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorSpecialization: doctor.specializationName,
      clinicRoomId: doctor.clinicRoomId,
      date,
      timeSlot,
      consultationType,
      symptomsNote: symptomsNote || 'General consultation request',
      status: 'pending',
      feeAmount: doctor.consultationFee,
      paymentStatus,
      transactionRef: txRef,
      paidAt: paymentStatus === 'successful' ? now : undefined,
      createdAt: now,
      isDemoData: false,
    };

    store.appointments.unshift(appointment);

    if (paymentStatus === 'successful') {
      const payment: PaymentRecord = {
        id: `pay-${crypto.randomUUID().slice(0, 8)}`,
        appointmentId: aptId,
        customerId: customer.id,
        customerName: customer.name,
        doctorName: doctor.name,
        amount: doctor.consultationFee,
        upiHandle,
        status: 'successful',
        transactionRef: txRef,
        createdAt: now,
        isDemoData: false,
      };
      store.payments.unshift(payment);
    }

    addNotification({
      userId: auth.id,
      title: 'Appointment Request Sent',
      titleHi: 'अपॉइंटमेंट अनुरोध भेजा गया',
      message: `Your request with ${doctor.name} for ${date} at ${timeSlot} is pending doctor confirmation.`,
      messageHi: `${doctor.name} के साथ ${date} (${timeSlot}) का आपका अनुरोध डॉक्टर की पुष्टि की प्रतीक्षा में है।`,
      category: 'booking',
    });

    addNotification({
      userId: doctor.userId,
      title: 'New Appointment Request',
      titleHi: 'नया अपॉइंटमेंट अनुरोध',
      message: `${customer.name} requested a ${consultationType} consultation on ${date} at ${timeSlot}.`,
      messageHi: `${customer.name} ने ${date} को ${timeSlot} बजे परामर्श का अनुरोध किया है।`,
      category: 'booking',
    });

    addActivity(
      'customer',
      customer.name,
      'APPOINTMENT_BOOKED',
      `Booked ${doctor.name} on ${date} at ${timeSlot} (Ref ${txRef}).`
    );
    saveStore(store);

    res.status(201).json({ appointment });
  });

  // Simulated UPI Payment Endpoint (Demo only - never processes real money or UPI PINs)
  app.post('/api/payments/demo', requireAuth, requireRole('customer'), (req: AuthedRequest, res) => {
    const amount = Number(req.body?.amount || 0);
    const upiHandle = String(req.body?.upiHandle || 'student.demo@okaxis').trim();
    const outcome = String(req.body?.outcome || 'successful') as 'successful' | 'pending' | 'failed';
    const doctorName = String(req.body?.doctorName || 'Doctor').trim();

    if (!['successful', 'pending', 'failed'].includes(outcome)) {
      res.status(400).json({ error: 'Invalid simulated payment outcome.' });
      return;
    }
    if (!upiHandle.includes('@')) {
      res.status(400).json({ error: 'Enter a valid demo UPI handle (e.g. name@okaxis).' });
      return;
    }

    const txRef = `TXN-AIHC-${Math.floor(100000 + Math.random() * 899999)}`;
    addNotification({
      userId: req.auth!.id,
      title:
        outcome === 'successful'
          ? 'Demo Payment Successful'
          : outcome === 'pending'
          ? 'Demo Payment Pending'
          : 'Demo Payment Failed',
      titleHi:
        outcome === 'successful'
          ? 'डेमो भुगतान सफल'
          : outcome === 'pending'
          ? 'डेमो भुगतान लंबित'
          : 'डेमो भुगतान विफल',
      message: `Simulated ₹${amount} UPI transaction for ${doctorName} status: ${outcome.toUpperCase()} (${txRef}).`,
      messageHi: `${doctorName} के लिए ₹${amount} का डेमो UPI लेन-देन स्थिति: ${outcome.toUpperCase()} (${txRef})।`,
      category: 'payment',
    });
    saveStore(store);

    res.json({
      simulated: true,
      status: outcome,
      transactionRef: txRef,
      amount,
      upiHandle,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/payments', requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    if (auth.role === 'admin') {
      res.json({ payments: store.payments });
      return;
    }
    if (auth.role === 'customer') {
      res.json({ payments: store.payments.filter((p) => p.customerId === auth.customerId) });
      return;
    }
    res.status(403).json({ error: 'Access denied' });
  });

  // Appointment Status Updates (Customer cancel / Doctor accept, reject, complete / Admin manage)
  app.patch('/api/appointments/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const apt = store.appointments.find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    const nextStatus = String(req.body?.status || '') as Appointment['status'];
    if (!['confirmed', 'rejected', 'cancelled', 'completed'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status update.' });
      return;
    }

    const auth = req.auth!;
    const doctor = store.doctors.find((d) => d.id === apt.doctorId);
    const customer = store.customers.find((c) => c.id === apt.customerId);

    if (auth.role === 'customer') {
      if (apt.customerId !== auth.customerId || nextStatus !== 'cancelled') {
        res.status(403).json({ error: 'Customers can only cancel their own appointments.' });
        return;
      }
    } else if (auth.role === 'doctor') {
      if (apt.doctorId !== auth.doctorId) {
        res.status(403).json({ error: 'You can only update appointments assigned to you.' });
        return;
      }
      if (doctor?.approvalStatus !== 'approved') {
        res.status(403).json({ error: 'Only Admin-approved doctors can manage appointments.' });
        return;
      }
      if (!['confirmed', 'rejected', 'completed'].includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid doctor status transition.' });
        return;
      }
    }

    apt.status = nextStatus;

    if (customer) {
      addNotification({
        userId: customer.userId,
        title: `Appointment ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
        titleHi: `अपॉइंटमेंट अपडेट: ${nextStatus}`,
        message: `Your appointment with ${apt.doctorName} on ${apt.date} (${apt.timeSlot}) is now ${nextStatus}.`,
        messageHi: `${apt.doctorName} के साथ ${apt.date} (${apt.timeSlot}) का अपॉइंटमेंट अब ${nextStatus} है।`,
        category: nextStatus === 'confirmed' ? 'confirmation' : 'decision',
      });
    }
    if (doctor && nextStatus === 'cancelled') {
      addNotification({
        userId: doctor.userId,
        title: 'Appointment Cancelled by Patient',
        titleHi: 'मरीज़ द्वारा अपॉइंटमेंट रद्द',
        message: `${apt.customerName} cancelled the slot on ${apt.date} at ${apt.timeSlot}.`,
        messageHi: `${apt.customerName} ने ${dateStr(apt.date)} (${apt.timeSlot}) का स्लॉट रद्द कर दिया है।`,
        category: 'decision',
      });
    }

    addActivity(
      auth.role,
      auth.name,
      `APPOINTMENT_${nextStatus.toUpperCase()}`,
      `Appointment ${apt.id} updated to ${nextStatus}.`
    );
    saveStore(store);

    res.json({ appointment: apt });
  });

  // Reviews & Ratings
  app.post('/api/reviews', requireAuth, requireRole('customer'), (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const appointmentId = String(req.body?.appointmentId || '');
    const rating = Number(req.body?.rating || 5);
    const comment = String(req.body?.comment || '').trim();

    const apt = store.appointments.find(
      (a) => a.id === appointmentId && a.customerId === auth.customerId
    );
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    if (apt.status !== 'completed' && apt.status !== 'confirmed') {
      res.status(400).json({ error: 'You can review confirmed or completed appointments.' });
      return;
    }
    if (store.reviews.some((r) => r.appointmentId === appointmentId)) {
      res.status(409).json({ error: 'You have already reviewed this appointment.' });
      return;
    }

    const review: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      appointmentId: apt.id,
      doctorId: apt.doctorId,
      doctorName: apt.doctorName,
      customerId: apt.customerId,
      customerName: apt.customerName,
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment || 'Helpful consultation.',
      createdAt: new Date().toISOString(),
      isDemoData: false,
    };
    store.reviews.unshift(review);

    const doc = store.doctors.find((d) => d.id === apt.doctorId);
    if (doc) {
      const docReviews = store.reviews.filter((r) => r.doctorId === doc.id);
      const sum = docReviews.reduce((acc, r) => acc + r.rating, 0);
      doc.reviewCount = docReviews.length;
      doc.rating = Number((sum / docReviews.length).toFixed(1));
    }

    saveStore(store);
    res.status(201).json({ review });
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.role === 'admin' ? 'usr-admin' : req.auth!.id;
    const list = store.notifications.filter(
      (n) => n.userId === userId || n.userId === 'ALL'
    );
    res.json({ notifications: list });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.role === 'admin' ? 'usr-admin' : req.auth!.id;
    store.notifications.forEach((n) => {
      if (n.userId === userId || n.userId === 'ALL') {
        n.read = true;
      }
    });
    saveStore(store);
    res.json({ ok: true });
  });

  // AI Health Chatbot (Demo Mode + Real AI Mode via Server-Side Gemini)
  app.post('/api/chat', requireAuth, async (req: AuthedRequest, res) => {
    const message = String(req.body?.message || '').trim();
    const mode = (req.body?.mode === 'ai' ? 'ai' : 'demo') as 'demo' | 'ai';
    const language = (req.body?.language === 'hi' ? 'hi' : 'en') as LanguageCode;
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    if (mode === 'demo') {
      const reply = generateDemoHealthReply(message, language);
      res.json({ reply, mode: 'demo', language });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'Real AI Mode requires a valid GEMINI_API_KEY configured on the server. Switch to Demo Mode or configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const systemInstruction = `You are the educational AI Health Care assistant ("Your Smart AI Health Partner") inside a school technology prototype.
STRICT SAFETY RULES:
1. Provide ONLY general health and wellness information, explain common symptoms in plain educational terms, and clearly explain when professional medical help or emergency care is needed.
2. NEVER diagnose a disease or condition.
3. NEVER prescribe medications, controlled substances, or recommend specific medicine dosages.
4. NEVER claim to replace a licensed physician.
5. For any red-flag symptoms (chest pain, difficulty breathing, fainting, severe bleeding, stroke signs, suicidal thoughts), immediately urge contacting emergency services.
6. Respond warmly and concisely (under 180 words) in ${language === 'hi' ? 'Hindi (हिन्दी)' : 'English'}.`;

      const transcript = history
        .map((h: { sender?: string; text?: string }) =>
          `${h.sender === 'user' ? 'User' : 'Assistant'}: ${String(h.text || '')}`
        )
        .join('\n');

      const prompt = transcript
        ? `${transcript}\nUser: ${message}`
        : message;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const replyText = (response.text || '').trim();
      if (!replyText) {
        res.status(502).json({ error: 'Empty response received from Gemini AI service.' });
        return;
      }
      res.json({ reply: replyText, mode: 'ai', language });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reach AI service.';
      res.status(502).json({
        error: `Gemini API request failed: ${msg}`,
      });
    }
  });

  // Admin Management Routes
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    const totalCustomers = store.customers.length;
    const totalDoctors = store.doctors.length;
    const approvedDoctors = store.doctors.filter((d) => d.approvalStatus === 'approved').length;
    const pendingDoctors = store.doctors.filter((d) => d.approvalStatus === 'pending_approval').length;
    const totalAppointments = store.appointments.length;
    const confirmedAppointments = store.appointments.filter((a) => a.status === 'confirmed').length;
    const cancelledAppointments = store.appointments.filter((a) => a.status === 'cancelled').length;
    const completedAppointments = store.appointments.filter((a) => a.status === 'completed').length;
    const totalDemoRevenue = store.payments
      .filter((p) => p.status === 'successful')
      .reduce((acc, p) => acc + p.amount, 0);

    res.json({
      stats: {
        totalCustomers,
        totalDoctors,
        approvedDoctors,
        pendingDoctors,
        totalAppointments,
        confirmedAppointments,
        cancelledAppointments,
        completedAppointments,
        totalDemoRevenue,
      },
      doctors: store.doctors,
      customers: store.customers,
      appointments: store.appointments,
      specializations: store.specializations,
      reviews: store.reviews,
      payments: store.payments,
      activityLogs: store.activityLogs,
      chatbotSettings: { ...store.chatbotSettings, geminiConfigured },
    });
  });

  app.patch('/api/admin/doctors/:id/approval', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const doc = store.doctors.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    const approvalStatus = String(req.body?.approvalStatus || '') as
      | 'approved'
      | 'rejected'
      | 'pending_approval';
    if (!['approved', 'rejected', 'pending_approval'].includes(approvalStatus)) {
      res.status(400).json({ error: 'Invalid approval status.' });
      return;
    }
    doc.approvalStatus = approvalStatus;
    addNotification({
      userId: doc.userId,
      title:
        approvalStatus === 'approved'
          ? 'Doctor Profile Approved'
          : approvalStatus === 'rejected'
          ? 'Doctor Application Rejected'
          : 'Profile Set to Pending',
      titleHi:
        approvalStatus === 'approved'
          ? 'डॉक्टर प्रोफ़ाइल स्वीकृत'
          : 'डॉक्टर आवेदन अद्यतन',
      message:
        approvalStatus === 'approved'
          ? 'Congratulations! Admin approved your credentials. Your profile is now active for patient bookings.'
          : 'Your doctor registration status was updated by the Administrator.',
      messageHi:
        approvalStatus === 'approved'
          ? 'बधाई हो! एडमिन ने आपके प्रमाणपत्र स्वीकृत कर दिए हैं। अब मरीज़ अपॉइंटमेंट बुक कर सकते हैं।'
          : 'एडमिन द्वारा आपकी डॉक्टर पंजीकरण स्थिति अपडेट की गई है।',
      category: 'approval',
    });
    addActivity(
      'admin',
      req.auth!.name,
      `DOCTOR_${approvalStatus.toUpperCase()}`,
      `${doc.name} set to ${approvalStatus}.`
    );
    saveStore(store);
    res.json({ doctor: doc });
  });

  app.patch('/api/admin/users/:userId/status', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.id === req.params.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const status = req.body?.accountStatus === 'blocked' ? 'blocked' : 'active';
    user.accountStatus = status;
    const doc = store.doctors.find((d) => d.userId === user.id);
    if (doc) doc.accountStatus = status;
    const cust = store.customers.find((c) => c.userId === user.id);
    if (cust) cust.accountStatus = status;

    addActivity(
      'admin',
      req.auth!.name,
      `ACCOUNT_${status.toUpperCase()}`,
      `${user.role} account ${user.name} (${user.email}) marked ${status}.`
    );
    saveStore(store);
    res.json({ ok: true, accountStatus: status });
  });

  app.post('/api/admin/specializations', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const name = String(req.body?.name || '').trim();
    const nameHi = String(req.body?.nameHi || name).trim();
    const description = String(req.body?.description || '').trim();
    const iconName = String(req.body?.iconName || 'Stethoscope').trim();
    if (!name) {
      res.status(400).json({ error: 'Specialization name is required.' });
      return;
    }
    const spec = {
      id: `spec-${crypto.randomUUID().slice(0, 6)}`,
      name,
      nameHi,
      description: description || `${name} clinical care`,
      descriptionHi: description || `${nameHi} परामर्श`,
      iconName,
      active: true,
    };
    store.specializations.push(spec);
    addActivity('admin', req.auth!.name, 'SPECIALIZATION_ADDED', `Added ${name}.`);
    saveStore(store);
    res.status(201).json({ specialization: spec });
  });

  app.patch('/api/admin/specializations/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const spec = store.specializations.find((s) => s.id === req.params.id);
    if (!spec) {
      res.status(404).json({ error: 'Specialization not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') spec.active = req.body.active;
    if (typeof req.body?.name === 'string' && req.body.name.trim()) spec.name = req.body.name.trim();
    saveStore(store);
    res.json({ specialization: spec });
  });

  app.patch('/api/admin/chatbot-settings', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const body = req.body || {};
    if (body.defaultMode === 'demo' || body.defaultMode === 'ai') {
      store.chatbotSettings.defaultMode = body.defaultMode;
    }
    if (typeof body.enableVoiceFeatures === 'boolean') {
      store.chatbotSettings.enableVoiceFeatures = body.enableVoiceFeatures;
    }
    if (typeof body.requireDemoPaymentBeforeBooking === 'boolean') {
      store.chatbotSettings.requireDemoPaymentBeforeBooking = body.requireDemoPaymentBeforeBooking;
    }
    if (typeof body.safetyBannerText === 'string' && body.safetyBannerText.trim()) {
      store.chatbotSettings.safetyBannerText = body.safetyBannerText.trim();
    }
    addActivity('admin', req.auth!.name, 'CHATBOT_SETTINGS_UPDATED', 'Updated AI Assistant and booking policies.');
    saveStore(store);
    res.json({ settings: { ...store.chatbotSettings, geminiConfigured } });
  });

  app.post('/api/admin/notifications/broadcast', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const title = String(req.body?.title || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!title || !message) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    addNotification({
      userId: 'ALL',
      title,
      titleHi: title,
      message,
      messageHi: message,
      category: 'system',
    });
    addActivity('admin', req.auth!.name, 'BROADCAST_SENT', title);
    saveStore(store);
    res.status(201).json({ ok: true });
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Health Care server running on http://0.0.0.0:${PORT}`);
  });
}

function dateStr(d: string): string {
  return d;
}

startServer().catch((err) => {
  console.error('Failed to start AI Health Care server:', err);
  process.exit(1);
});
