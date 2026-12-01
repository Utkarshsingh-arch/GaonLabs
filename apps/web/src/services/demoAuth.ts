import { AccountPortalType, DemoProfile } from '../types';

export const DEMO_PROFILES: Record<string, DemoProfile & { passwordHint: string }> = {
  asha: {
    accountType: 'LEARNER',
    accountId: 'learner-demo-asha',
    name: 'Asha Rao',
    email: 'asha.cbse@gaonlab.demo',
    passwordHint: 'Demo@123',
    educationLevel: 'school',
    boardId: 'CBSE',
    boardName: 'Central Board of Secondary Education',
    grade: 8,
    medium: 'en',
    mediumName: 'English',
    subjects: ['Mathematics', 'Science'],
    schoolName: 'Govt. Model Middle School, Hosur',
    interests: 'Robotics, Plant Biology, Star Gazing',
  },
  kavya: {
    accountType: 'LEARNER',
    accountId: 'learner-demo-kavya',
    name: 'Kavya Hegde',
    email: 'kavya.ktbs@gaonlab.demo',
    passwordHint: 'Demo@123',
    educationLevel: 'school',
    boardId: 'KARNATAKA_STATE_BOARD',
    boardName: 'Karnataka State Board',
    grade: 7,
    medium: 'kn',
    mediumName: 'Kannada (ಕನ್ನಡ)',
    subjects: ['Mathematics', 'Science'],
    schoolName: 'GHS Sirsi, Uttara Kannada',
    interests: 'Soil Science, Farming Tools, Arithmetic Puzzles',
  },
  ramesh: {
    accountType: 'ADULT_WORKER',
    accountId: 'kaushal-demo-worker',
    name: 'Ramesh Kumar',
    email: 'ramesh.kaushal@gaonlab.demo',
    passwordHint: 'Demo@123',
    boardId: 'KAUSHAL',
    boardName: 'GaonLab Kaushal',
    grade: 0,
    medium: 'kn',
    mediumName: 'Kannada (ಕನ್ನಡ)',
    subjects: ['Electrical'],
    district: 'Mandya',
    town: 'Maddur',
    preferredLanguage: 'kn',
    isAdultConfirmed: true,
    interests: 'Two-Way Switch Wiring, Rural Electrical Maintenance',
  },
  suresh: {
    accountType: 'EMPLOYER',
    accountId: 'kaushal-demo-employer',
    name: 'Suresh Electricals',
    email: 'suresh.employer@gaonlab.demo',
    passwordHint: 'Demo@123',
    boardId: 'KAUSHAL',
    boardName: 'GaonLab Kaushal',
    grade: 0,
    medium: 'en',
    mediumName: 'English',
    subjects: ['Electrical'],
    district: 'Mandya',
    town: 'Maddur',
    preferredLanguage: 'en',
    organizationName: 'Suresh Electricals',
    businessType: 'Electrical Contractor',
  },
};

const PORTAL_ROUTES: Record<AccountPortalType, string> = {
  LEARNER: '/app/dashboard',
  ADULT_WORKER: '/kaushal/passport',
  EMPLOYER: '/kaushal/employer',
};

export function isEngineeringStudentProfile(profile?: Partial<DemoProfile> | null): boolean {
  if (!profile) return false;
  if (profile.accountType && profile.accountType !== 'LEARNER') return false;
  return (
    profile.educationLevel === 'undergraduate' &&
    profile.academicStream === 'engineering'
  );
}

export function getPortalRouteForAccountType(accountType?: AccountPortalType): string {
  if (!accountType) return PORTAL_ROUTES.LEARNER;
  return PORTAL_ROUTES[accountType] ?? PORTAL_ROUTES.LEARNER;
}

export function getPortalRouteForProfile(profile?: Partial<DemoProfile> | null): string {
  if (!profile) return PORTAL_ROUTES.LEARNER;
  if (profile.accountType === 'ADULT_WORKER' || profile.accountType === 'EMPLOYER') {
    return getPortalRouteForAccountType(profile.accountType);
  }
  if (isEngineeringStudentProfile(profile)) {
    return '/engineering';
  }
  return PORTAL_ROUTES.LEARNER;
}

const STORAGE_KEY = 'gaonlab_demo_session';

export function getDemoSession(): DemoProfile | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoProfile;
  } catch {
    return null;
  }
}

export function setDemoSession(profile: DemoProfile): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to save demo session to sessionStorage:', err);
  }
}

export function clearDemoSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear demo session:', err);
  }
}
