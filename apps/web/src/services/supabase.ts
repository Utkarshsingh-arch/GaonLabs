import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { AccountPortalType, DemoProfile } from '../types';
import { setDemoSession, clearDemoSession, getDemoSession } from './demoAuth';

function cleanEnvString(val: any, fallback: string): string {
  if (!val || typeof val !== 'string') return fallback;
  const cleaned = val.replace(/^["']|["']$/g, '').trim();
  try {
    if (fallback.startsWith('http')) {
      new URL(cleaned);
    }
    return cleaned || fallback;
  } catch {
    return fallback;
  }
}

const rawUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const rawKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

const SUPABASE_URL = cleanEnvString(rawUrl, 'https://eqiklrnddocsymrnsppk.supabase.co');
const SUPABASE_ANON_KEY = cleanEnvString(rawKey, 'sb_publishable_Fn-AHpU2VKpfj9HFRaCklg_nJI3JZdj');

function createSafeSupabaseClient(): SupabaseClient {
  try {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Failed to initialize Supabase client:', err);
    return {
      auth: {
        signUp: async () => ({ data: { user: null, session: null }, error: new Error('Supabase not configured') }),
        signInWithPassword: async () => ({ data: { user: null, session: null }, error: new Error('Supabase not configured') }),
        signOut: async () => ({ error: null }),
        getSession: async () => ({ data: { session: null }, error: null }),
      },
      from: () => ({ select: () => Promise.resolve({ data: [], error: null }) }),
    } as any;
  }
}

export const supabase: SupabaseClient = createSafeSupabaseClient();

const LANGUAGE_LABELS: Record<'en' | 'hi' | 'kn', string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  kn: 'Kannada (ಕನ್ನಡ)',
};

function parseAccountType(value: unknown): AccountPortalType {
  if (value === 'ADULT_WORKER' || value === 'EMPLOYER' || value === 'LEARNER') {
    return value;
  }
  return 'LEARNER';
}

function parsePreferredLanguage(value: unknown): 'en' | 'hi' | 'kn' {
  if (value === 'hi' || value === 'kn' || value === 'en') {
    return value;
  }
  return 'en';
}

function buildProfileFromSupabaseUser(user: User, fallbackEmail?: string): DemoProfile {
  const meta = user.user_metadata || {};
  const accountType = parseAccountType(meta.accountType);
  const medium = typeof meta.medium === 'string' && meta.medium ? meta.medium : parsePreferredLanguage(meta.preferredLanguage);
  const mediumName =
    typeof meta.mediumName === 'string' && meta.mediumName
      ? meta.mediumName
      : LANGUAGE_LABELS[parsePreferredLanguage(medium)];

  return {
    accountType,
    accountId: meta.accountId || user.id || user.email || fallbackEmail,
    name: meta.name || meta.organizationName || user.email?.split('@')[0] || 'User',
    email: user.email || fallbackEmail || '',
    boardId: meta.boardId || (accountType === 'LEARNER' ? 'CBSE' : 'KAUSHAL'),
    boardName:
      meta.boardName ||
      (accountType === 'LEARNER' ? 'Central Board of Secondary Education' : 'GaonLab Kaushal'),
    grade: accountType === 'LEARNER' ? Number(meta.grade) || 8 : 0,
    medium,
    mediumName,
    subjects: Array.isArray(meta.subjects)
      ? meta.subjects
      : accountType === 'LEARNER'
        ? ['Mathematics', 'Science']
        : ['Electrical'],
    schoolName: meta.schoolName,
    district: meta.district,
    town: meta.town,
    preferredLanguage: meta.preferredLanguage ? parsePreferredLanguage(meta.preferredLanguage) : undefined,
    isAdultConfirmed: typeof meta.isAdultConfirmed === 'boolean' ? meta.isAdultConfirmed : undefined,
    organizationName: meta.organizationName,
    businessType: meta.businessType,
  };
}

export interface SignUpStudentParams {
  accountType?: AccountPortalType;
  name: string;
  email: string;
  password: string;
  boardId: string;
  boardName: string;
  grade: number;
  medium: string;
  mediumName: string;
  schoolName?: string;
  district?: string;
  town?: string;
  preferredLanguage?: 'en' | 'hi' | 'kn';
  isAdultConfirmed?: boolean;
  organizationName?: string;
  businessType?: string;
}

export interface SignUpKaushalParams {
  accountType: 'ADULT_WORKER' | 'EMPLOYER';
  name: string;
  email: string;
  password: string;
  district: string;
  town: string;
  preferredLanguage?: 'en' | 'hi' | 'kn';
  isAdultConfirmed?: boolean;
  organizationName?: string;
  businessType?: string;
}

/**
 * Register a new individual student with Supabase Auth and save profile metadata.
 */
export async function signUpStudent(params: SignUpStudentParams) {
  const {
    accountType = 'LEARNER',
    name,
    email,
    password,
    boardId,
    boardName,
    grade,
    medium,
    mediumName,
    schoolName,
    district,
    town,
    preferredLanguage,
    isAdultConfirmed,
    organizationName,
    businessType,
  } = params;

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const metadata = {
    accountType,
    name: trimmedName,
    boardId,
    boardName,
    grade,
    medium,
    mediumName,
    schoolName: accountType === 'LEARNER' ? schoolName || 'Rural Model School' : undefined,
    subjects: accountType === 'LEARNER' ? ['Mathematics', 'Science'] : ['Electrical'],
    district: district?.trim(),
    town: town?.trim(),
    preferredLanguage,
    isAdultConfirmed,
    organizationName: organizationName?.trim(),
    businessType: businessType?.trim(),
  };

  const { data, error } = await supabase.auth.signUp({
    email: trimmedEmail,
    password,
    options: { data: metadata },
  });

  if (error) {
    throw error;
  }

  const profile: DemoProfile = {
    accountType,
    accountId: data.user?.id || trimmedEmail.toLowerCase(),
    name: trimmedName,
    email: trimmedEmail,
    boardId,
    boardName,
    grade,
    medium,
    mediumName,
    subjects: metadata.subjects,
    schoolName: metadata.schoolName,
    district: metadata.district,
    town: metadata.town,
    preferredLanguage,
    isAdultConfirmed,
    organizationName: metadata.organizationName,
    businessType: metadata.businessType,
  };

  setDemoSession(profile);
  return { user: data.user, session: data.session, profile };
}

/**
 * Register an adult worker or employer account with Supabase Auth and Kaushal role metadata.
 */
export async function signUpKaushalUser(params: SignUpKaushalParams) {
  const lang = params.preferredLanguage ?? 'en';
  return signUpStudent({
    accountType: params.accountType,
    name: params.organizationName?.trim() || params.name,
    email: params.email,
    password: params.password,
    boardId: 'KAUSHAL',
    boardName: 'GaonLab Kaushal',
    grade: 0,
    medium: lang,
    mediumName: LANGUAGE_LABELS[lang],
    district: params.district,
    town: params.town,
    preferredLanguage: lang,
    isAdultConfirmed: params.accountType === 'ADULT_WORKER' ? Boolean(params.isAdultConfirmed) : undefined,
    organizationName: params.organizationName,
    businessType: params.businessType,
  });
}

/**
 * Sign in an existing user with email & password.
 */
export async function signInStudent(email: string, password: string, fallbackAccountType?: AccountPortalType) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  const user = data.user;
  const profile = buildProfileFromSupabaseUser(user, email.trim());
  if (!user.user_metadata?.accountType && fallbackAccountType) {
    profile.accountType = fallbackAccountType;
  }

  setDemoSession(profile);
  return { user: data.user, session: data.session, profile };
}

/**
 * Sign out current user from Supabase and clear session.
 */
export async function signOutStudent() {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('Supabase signOut warning:', err);
  } finally {
    clearDemoSession();
  }
}

/**
 * Check if a user is authenticated via Supabase session or demo session.
 */
export async function getActiveStudentSession(): Promise<DemoProfile | null> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      const profile = buildProfileFromSupabaseUser(data.session.user);
      setDemoSession(profile);
      return profile;
    }
  } catch (err) {
    console.warn('Error fetching Supabase session:', err);
  }

  return getDemoSession();
}
