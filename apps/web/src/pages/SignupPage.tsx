import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Briefcase,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { fetchBoards, fetchCatalogue, getApiBaseUrl } from '../services/api';
import { getPortalRouteForAccountType } from '../services/demoAuth';
import { signUpKaushalUser, signUpStudent } from '../services/supabase';
import { AccountPortalType, EducationBoard } from '../types';

const SIGNUP_TABS: Array<{
  id: AccountPortalType;
  label: string;
  heading: string;
  subtitle: string;
  ctaLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'LEARNER',
    label: 'Student Learning',
    heading: 'Student Registration',
    subtitle: 'Create your individual GaonLabs account to access verified textbooks & STEM labs',
    ctaLabel: 'Complete Registration & Open Dashboard',
    icon: GraduationCap,
  },
  {
    id: 'ADULT_WORKER',
    label: 'Applying for Employment',
    heading: 'Kaushal Worker Registration',
    subtitle: 'Build a verified adult Skill Passport, complete practical Task Cards, and apply locally',
    ctaLabel: 'Create Skill Passport',
    icon: Briefcase,
  },
  {
    id: 'EMPLOYER',
    label: 'Employer Login',
    heading: 'Employer & Contractor Registration',
    subtitle: 'Post local trade vacancies, review consented evidence proofs, and hire verified workers',
    ctaLabel: 'Create Employer Account',
    icon: Building2,
  },
];

function resolveInitialPortal(rawParam: string | null): AccountPortalType {
  if (rawParam === 'ADULT_WORKER' || rawParam === 'worker') return 'ADULT_WORKER';
  if (rawParam === 'EMPLOYER' || rawParam === 'employer') return 'EMPLOYER';
  return 'LEARNER';
}

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activePortal, setActivePortal] = useState<AccountPortalType>(() =>
    resolveInitialPortal(searchParams.get('portal'))
  );

  // Common auth states
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Student Learning states
  const [boardId, setBoardId] = useState<string>('CBSE');
  const [grade, setGrade] = useState<number>(8);
  const [medium, setMedium] = useState<string>('en');

  // Adult Worker & Employer states
  const [isAdultConfirmed, setIsAdultConfirmed] = useState<boolean>(false);
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'hi' | 'kn'>('kn');
  const [district, setDistrict] = useState<string>('Mandya');
  const [town, setTown] = useState<string>('Maddur');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [businessType, setBusinessType] = useState<string>('Electrical Contractor');

  // Loading & error states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Curriculum availability checking (Student Learning only)
  const [boards, setBoards] = useState<EducationBoard[]>([]);
  const [isCheckingCurriculum, setIsCheckingCurriculum] = useState<boolean>(false);
  const [isCurriculumAvailable, setIsCurriculumAvailable] = useState<boolean>(true);
  const [curriculumCount, setCurriculumCount] = useState<number>(2);

  const currentTab = SIGNUP_TABS.find((t) => t.id === activePortal) ?? SIGNUP_TABS[0];

  useEffect(() => {
    if (activePortal !== 'LEARNER') return;
    fetchBoards().then((res) => {
      if (res.data && res.data.length > 0) {
        setBoards(res.data);
      }
    });
  }, [activePortal]);

  const availableMediums =
    boardId === 'KARNATAKA_STATE_BOARD'
      ? [
          { code: 'kn', name: 'ಕನ್ನಡ (Kannada)' },
          { code: 'en', name: 'English' },
        ]
      : [
          { code: 'en', name: 'English' },
          { code: 'hi', name: 'हिन्दी (Hindi)' },
          { code: 'ur', name: 'اردو (Urdu)' },
        ];

  useEffect(() => {
    if (activePortal !== 'LEARNER') return;
    setIsCheckingCurriculum(true);
    fetchCatalogue({ boardId, grade, medium })
      .then((res) => {
        const count = res.data?.length || 0;
        setCurriculumCount(count);
        setIsCurriculumAvailable(count > 0);
      })
      .catch(() => {
        setIsCurriculumAvailable(false);
      })
      .finally(() => {
        setIsCheckingCurriculum(false);
      });
  }, [activePortal, boardId, grade, medium]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSuccessMessage(null);

    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setAuthError('Passwords do not match. Please verify your password.');
      return;
    }

    if (activePortal === 'ADULT_WORKER' && !isAdultConfirmed) {
      setAuthError('Please confirm that you are 18 years or older to open an adult Kaushal employment passport.');
      return;
    }

    if (activePortal === 'EMPLOYER' && !organizationName.trim()) {
      setAuthError('Please enter your business or contractor name.');
      return;
    }

    setIsLoading(true);

    try {
      if (activePortal === 'LEARNER') {
        const selectedBoardObj = boards.find((b) => b.id === boardId);
        const mediumObj = availableMediums.find((m) => m.code === medium);

        await signUpStudent({
          accountType: 'LEARNER',
          name: name.trim() || 'Student',
          email: email.trim(),
          password,
          boardId,
          boardName: selectedBoardObj?.name || boardId,
          grade,
          medium,
          mediumName: mediumObj?.name || medium,
          schoolName: 'Govt. Model School',
        });
        setSuccessMessage('Student account successfully created! Redirecting to your dashboard...');
      } else {
        const { profile } = await signUpKaushalUser({
          accountType: activePortal,
          name: name.trim() || (activePortal === 'EMPLOYER' ? organizationName.trim() : 'Kaushal Worker'),
          email: email.trim(),
          password,
          district: district.trim() || 'Mandya',
          town: town.trim() || 'Maddur',
          preferredLanguage,
          isAdultConfirmed: activePortal === 'ADULT_WORKER' ? isAdultConfirmed : undefined,
          organizationName: activePortal === 'EMPLOYER' ? organizationName.trim() : undefined,
          businessType: activePortal === 'EMPLOYER' ? businessType.trim() : undefined,
        });

        // Best-effort sync to Kaushal backend so the worker/employer record is immediately persisted
        try {
          const baseUrl = getApiBaseUrl();
          if (activePortal === 'ADULT_WORKER') {
            await fetch(`${baseUrl}/api/v1/kaushal/workers/me`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                accountId: profile.accountId,
                displayName: profile.name,
                preferredLanguage,
                district: profile.district,
                town: profile.town,
                isAdultConfirmed: true,
              }),
            });
          } else {
            await fetch(`${baseUrl}/api/v1/kaushal/employer/profile`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                accountId: profile.accountId,
                organizationName: organizationName.trim(),
                contactName: name.trim() || organizationName.trim(),
                businessType: businessType.trim() || 'Local Contractor',
                district: profile.district,
                town: profile.town,
              }),
            });
          }
        } catch {
          // Portal page also initializes profile if offline during signup
        }

        setSuccessMessage(
          activePortal === 'ADULT_WORKER'
            ? 'Adult Skill Passport created! Opening Kaushal Passport...'
            : 'Employer account created! Opening Employer Portal...'
        );
      }

      setTimeout(() => {
        navigate(getPortalRouteForAccountType(activePortal));
      }, 900);
    } catch (err: any) {
      console.error('Sign up error:', err);
      setAuthError(err.message || 'Failed to create account. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#FBFAF9] flex items-center justify-center p-4 sm:p-6 py-12">
      <div className="max-w-2xl w-full bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] p-7 sm:p-9 shadow-soft-sm">
        {/* 3-Tab Portal Segmented Control */}
        <div
          role="tablist"
          aria-label="Account portal type"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] mb-6"
        >
          {SIGNUP_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = tab.id === activePortal;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActivePortal(tab.id);
                  setAuthError(null);
                  setSuccessMessage(null);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFFFFF] text-[#352F2A] shadow-soft-sm border border-[#FFD9B8]'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#FA9C4D]' : 'text-[#9E9B97]'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#FFEEDD] text-[#FA9C4D] flex items-center justify-center mx-auto mb-3 shadow-soft-sm">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#352F2A] tracking-tight">{currentTab.heading}</h1>
          <p className="text-xs text-[#636160] mt-1 font-medium">{currentTab.subtitle}</p>
        </div>

        {/* Success Alert Banner */}
        {successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#CEECDA] border border-[#A1DCB9] text-xs text-[#389461] flex items-center gap-2.5 font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert Banner */}
        {authError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs text-[#E5484D] flex items-center gap-2.5 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Basic Account Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#352F2A] mb-1.5">
                {activePortal === 'LEARNER'
                  ? 'Student Full Name *'
                  : activePortal === 'ADULT_WORKER'
                    ? 'Worker Full Name *'
                    : 'Contact Person Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  activePortal === 'LEARNER'
                    ? 'e.g. Asha Rao'
                    : activePortal === 'ADULT_WORKER'
                      ? 'e.g. Ramesh Kumar'
                      : 'e.g. Suresh Gowda'
                }
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all font-mono"
              />
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Account Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E9B97] hover:text-[#352F2A]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Confirm Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all font-mono"
                />
              </div>
            </div>
          </div>

          {/* Role-Specific Fields: STUDENT LEARNING */}
          {activePortal === 'LEARNER' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#352F2A] mb-2">Select Education Board *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBoardId('CBSE')}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      boardId === 'CBSE'
                        ? 'border-[#FA9C4D] bg-[#FFEEDD]/60 shadow-soft-sm'
                        : 'border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#352F2A]">CBSE</span>
                      {boardId === 'CBSE' && (
                        <span className="text-[10px] font-bold text-[#48AF76] bg-[#CEECDA] px-2 py-0.5 rounded-full">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#636160]">Central Board of Secondary Education (NCERT)</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBoardId('KARNATAKA_STATE_BOARD')}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      boardId === 'KARNATAKA_STATE_BOARD'
                        ? 'border-[#FA9C4D] bg-[#FFEEDD]/60 shadow-soft-sm'
                        : 'border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#352F2A]">Karnataka State Board</span>
                      {boardId === 'KARNATAKA_STATE_BOARD' && (
                        <span className="text-[10px] font-bold text-[#48AF76] bg-[#CEECDA] px-2 py-0.5 rounded-full">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#636160]">Karnataka School Examination Board (KTBS / DSERT)</p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Class / Grade *</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  >
                    {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g}>
                        Class {g} {g === 8 ? '(Recommended)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Medium of Instruction *</label>
                  <select
                    value={medium}
                    onChange={(e) => setMedium(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  >
                    {availableMediums.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] flex items-center justify-between text-xs">
                <span className="text-[#636160] font-medium">Curriculum Database Ingestion:</span>
                {isCheckingCurriculum ? (
                  <span className="text-[#9E9B97] font-semibold">Checking repository...</span>
                ) : isCurriculumAvailable ? (
                  <span className="text-[#48AF76] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {curriculumCount} Prescribed Subjects Available
                  </span>
                ) : (
                  <span className="text-[#FA9C4D] font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Ingestion Pending
                  </span>
                )}
              </div>
            </>
          )}

          {/* Role-Specific Fields: APPLYING FOR EMPLOYMENT (ADULT_WORKER) */}
          {activePortal === 'ADULT_WORKER' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Preferred Language *</label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'hi' | 'kn')}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  >
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">District *</label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Mandya"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Town / Taluk *</label>
                  <input
                    type="text"
                    required
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    placeholder="e.g. Maddur"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAdultConfirmed}
                  onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-[#D9D6D0] text-[#FA9C4D] focus:ring-[#FA9C4D]"
                />
                <div className="text-xs text-[#352F2A] leading-relaxed">
                  <span className="font-bold">Adult Employment Confirmation (18+): </span>
                  <span className="text-[#636160]">
                    I confirm I am an adult (18 years or older) creating a GaonLab Kaushal employment &amp; verification passport. Adult employment records stay strictly isolated from K-12 minor student profiles.
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Role-Specific Fields: EMPLOYER LOGIN */}
          {activePortal === 'EMPLOYER' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">
                    Business / Contractor Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g. Suresh Electricals"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Business Trade Type *</label>
                  <input
                    type="text"
                    required
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    placeholder="e.g. Electrical Contractor"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">District *</label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Mandya"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Town / Taluk *</label>
                  <input
                    type="text"
                    required
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    placeholder="e.g. Maddur"
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#F2FAF5] border border-[#CEECDA] text-[11px] text-[#389461] flex items-center gap-2 font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Employers only view applicant evidence, verified credentials, and learning history explicitly consented via ShareGrant.
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-extrabold shadow-orange-glow transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <span>Creating Account...</span>
            ) : (
              <>
                <span>{currentTab.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#636160]">
          Already have an account?{' '}
          <Link to={`/signin?portal=${activePortal}`} className="font-bold text-[#FA9C4D] hover:underline">
            Sign In with Email &amp; Password
          </Link>
        </div>
      </div>
    </div>
  );
};
