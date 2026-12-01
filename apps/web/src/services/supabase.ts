import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  AcademicStream,
  AccountPortalType,
  DemoProfile,
  EducationLevel,
} from '../types';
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

function parseEducationLevel(value: unknown): EducationLevel {
  return value === 'undergraduate' ? 'undergraduate' : 'school';
}

function parseAcademicStream(value: unknown): AcademicStream | undefined {
  return value === 'engineering' ? 'engineering' : undefined;
}

const LOCAL_PROFILE_REGISTRY_KEY = 'gaonlabs_registered_profiles_v1';

interface StoredLocalProfileRecord {
  profile: DemoProfile;
  credentialHash: string;
}

function hashCredential(email: string, password: string): string {
  const raw = `${email.trim().toLowerCase()}::${password}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a:${(hash >>> 0).toString(16)}`;
}

function readLocalRegisteredProfiles(): Record<string, StoredLocalProfileRecord> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_REGISTRY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredLocalProfileRecord>) : {};
  } catch {
    return {};
  }
}

export function getSavedLocalStudentProfile(email: string): DemoProfile | null {
  const key = email.trim().toLowerCase();
  const map = readLocalRegisteredProfiles();
  return map[key]?.profile || null;
}

function saveLocalRegisteredProfile(profile: DemoProfile, password?: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = profile.email.trim().toLowerCase();
    const map = readLocalRegisteredProfiles();
    const existing = map[key];
    map[key] = {
      profile,
      credentialHash: password
        ? hashCredential(profile.email, password)
        : existing?.credentialHash || '',
    };
    window.localStorage.setItem(LOCAL_PROFILE_REGISTRY_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function buildProfileFromSupabaseUser(user: User, fallbackEmail?: string): DemoProfile {
  const meta = user.user_metadata || {};
  const accountType = parseAccountType(meta.accountType);
  const medium =
    typeof meta.medium === 'string' && meta.medium
      ? meta.medium
      : parsePreferredLanguage(meta.preferredLanguage);
  const mediumName =
    typeof meta.mediumName === 'string' && meta.mediumName
      ? meta.mediumName
      : LANGUAGE_LABELS[parsePreferredLanguage(medium)];
  const email = user.email || fallbackEmail || '';
  const localProfile = email ? getSavedLocalStudentProfile(email) : null;
  const educationLevel =
    accountType === 'LEARNER'
      ? meta.educationLevel
        ? parseEducationLevel(meta.educationLevel)
        : localProfile?.educationLevel || 'school'
      : undefined;

  const isEng =
    accountType === 'LEARNER' &&
    educationLevel === 'undergraduate' &&
    (meta.academicStream === 'engineering' || localProfile?.academicStream === 'engineering');

  return {
    accountType,
    accountId: meta.accountId || user.id || email,
    name: meta.name || meta.organizationName || localProfile?.name || email.split('@')[0] || 'User',
    email,
    educationLevel,
    academicStream: isEng
      ? parseAcademicStream(meta.academicStream || localProfile?.academicStream)
      : undefined,
    universityId: isEng ? meta.universityId || localProfile?.universityId : undefined,
    universityName: isEng ? meta.universityName || localProfile?.universityName : undefined,
    universityState: isEng ? meta.universityState || localProfile?.universityState : undefined,
    academicFramework: isEng
      ? meta.academicFramework || localProfile?.academicFramework
      : undefined,
    engineeringBranchId: isEng
      ? meta.engineeringBranchId || localProfile?.engineeringBranchId
      : undefined,
    engineeringBranchName: isEng
      ? meta.engineeringBranchName || localProfile?.engineeringBranchName
      : undefined,
    currentSemester: isEng
      ? Number(meta.currentSemester || localProfile?.currentSemester) || 1
      : undefined,
    boardId:
      meta.boardId ||
      (accountType === 'LEARNER'
        ? isEng
          ? 'ENGINEERING'
          : 'CBSE'
        : 'KAUSHAL'),
    boardName:
      meta.boardName ||
      (accountType === 'LEARNER'
        ? isEng
          ? meta.universityName || 'Undergraduate Engineering'
          : 'Central Board of Secondary Education'
        : 'GaonLab Kaushal'),
    grade: accountType === 'LEARNER' ? (isEng ? 0 : Number(meta.grade) || 8) : 0,
    medium,
    mediumName,
    subjects: Array.isArray(meta.subjects)
      ? meta.subjects
      : accountType === 'LEARNER'
        ? isEng
          ? []
          : ['Mathematics', 'Science']
        : ['Electrical'],
    schoolName: isEng ? undefined : meta.schoolName,
    district: meta.district,
    town: meta.town,
    preferredLanguage: meta.preferredLanguage
      ? parsePreferredLanguage(meta.preferredLanguage)
      : undefined,
    isAdultConfirmed:
      typeof meta.isAdultConfirmed === 'boolean' ? meta.isAdultConfirmed : undefined,
    organizationName: meta.organizationName,
    businessType: meta.businessType,
  };
}

export interface SignUpStudentParams {
  accountType?: AccountPortalType;
  name: string;
  email: string;
  password: string;
  educationLevel?: EducationLevel;
  academicStream?: AcademicStream;
  universityId?: string;
  universityName?: string;
  universityState?: string;
  academicFramework?: string;
  engineeringBranchId?: string;
  engineeringBranchName?: string;
  currentSemester?: number;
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
    educationLevel = accountType === 'LEARNER' ? 'school' : undefined,
    academicStream,
    universityId,
    universityName,
    universityState,
    academicFramework,
    engineeringBranchId,
    engineeringBranchName,
    currentSemester,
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

  const isEngineering =
    accountType === 'LEARNER' &&
    educationLevel === 'undergraduate' &&
    academicStream === 'engineering';

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const metadata = {
    accountType,
    name: trimmedName,
    educationLevel: accountType === 'LEARNER' ? educationLevel : undefined,
    academicStream: isEngineering ? academicStream : undefined,
    universityId: isEngineering ? universityId : undefined,
    universityName: isEngineering ? universityName : undefined,
    universityState: isEngineering ? universityState : undefined,
    academicFramework: isEngineering ? academicFramework : undefined,
    engineeringBranchId: isEngineering ? engineeringBranchId : undefined,
    engineeringBranchName: isEngineering ? engineeringBranchName : undefined,
    currentSemester: isEngineering ? currentSemester : undefined,
    boardId: isEngineering ? 'ENGINEERING' : boardId,
    boardName: isEngineering ? universityName || 'Undergraduate Engineering' : boardName,
    grade: isEngineering ? 0 : grade,
    medium,
    mediumName,
    schoolName:
      accountType === 'LEARNER' && !isEngineering
        ? schoolName || 'Rural Model School'
        : undefined,
    subjects:
      accountType === 'LEARNER'
        ? isEngineering
          ? []
          : ['Mathematics', 'Science']
        : ['Electrical'],
    district: district?.trim(),
    town: town?.trim(),
    preferredLanguage,
    isAdultConfirmed,
    organizationName: organizationName?.trim(),
    businessType: businessType?.trim(),
  };

  let supabaseUser: User | null = null;
  let supabaseSession: any = null;

  try {
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: { data: metadata },
    });

    if (error) {
      // Allow offline/local-first registration continuity if network/rate-limit fails,
      // while rethrowing genuine duplicate/validation errors.
      const msg = error.message?.toLowerCase() || '';
      const isNetworkOrUnavailable =
        msg.includes('fetch') || msg.includes('network') || msg.includes('not configured');
      if (!isNetworkOrUnavailable) {
        throw error;
      }
    } else {
      supabaseUser = data.user;
      supabaseSession = data.session;
    }
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    const isNetworkOrUnavailable =
      msg.includes('fetch') || msg.includes('network') || msg.includes('not configured');
    if (!isNetworkOrUnavailable) {
      throw err;
    }
  }

  const profile: DemoProfile = {
    accountType,
    accountId: supabaseUser?.id || trimmedEmail.toLowerCase(),
    name: trimmedName,
    email: trimmedEmail,
    educationLevel: metadata.educationLevel,
    academicStream: metadata.academicStream,
    universityId: metadata.universityId,
    universityName: metadata.universityName,
    universityState: metadata.universityState,
    academicFramework: metadata.academicFramework,
    engineeringBranchId: metadata.engineeringBranchId,
    engineeringBranchName: metadata.engineeringBranchName,
    currentSemester: metadata.currentSemester,
    boardId: metadata.boardId,
    boardName: metadata.boardName,
    grade: metadata.grade,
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

  saveLocalRegisteredProfile(profile, password);
  setDemoSession(profile);
  return { user: supabaseUser, session: supabaseSession, profile };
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
export async function signInStudent(
  email: string,
  password: string,
  fallbackAccountType?: AccountPortalType
) {
  const normalizedEmail = email.trim();

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (!error && data.user) {
      const profile = buildProfileFromSupabaseUser(data.user, normalizedEmail);
      if (!data.user.user_metadata?.accountType && fallbackAccountType) {
        profile.accountType = fallbackAccountType;
      }
      setDemoSession(profile);
      return { user: data.user, session: data.session, profile };
    }

    // Check offline/local registered profile fallback if Supabase is unreachable or confirmation is pending locally
    const localMap = readLocalRegisteredProfiles();
    const localRecord = localMap[normalizedEmail.toLowerCase()];
    if (localRecord && localRecord.credentialHash === hashCredential(normalizedEmail, password)) {
      const msg = (error?.message || '').toLowerCase();
      if (
        msg.includes('email not confirmed') ||
        msg.includes('fetch') ||
        msg.includes('network') ||
        msg.includes('not configured')
      ) {
        setDemoSession(localRecord.profile);
        return { user: null, session: null, profile: localRecord.profile };
      }
    }

    if (error) throw error;
    throw new Error('Invalid login credentials.');
  } catch (err: any) {
    const localMap = readLocalRegisteredProfiles();
    const localRecord = localMap[normalizedEmail.toLowerCase()];
    const msg = String(err?.message || '').toLowerCase();
    if (
      localRecord &&
      localRecord.credentialHash === hashCredential(normalizedEmail, password) &&
      (msg.includes('fetch') ||
        msg.includes('network') ||
        msg.includes('email not confirmed') ||
        msg.includes('not configured'))
    ) {
      setDemoSession(localRecord.profile);
      return { user: null, session: null, profile: localRecord.profile };
    }
    throw err;
  }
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
