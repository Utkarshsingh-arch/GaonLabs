import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Lock,
  Mail,
  Check,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  Briefcase,
  Building2,
} from 'lucide-react';
import { DEMO_PROFILES, getPortalRouteForAccountType, setDemoSession } from '../services/demoAuth';
import { signInStudent } from '../services/supabase';
import { AccountPortalType } from '../types';

interface PortalTabMeta {
  id: AccountPortalType;
  label: string;
  heading: string;
  subtitle: string;
  ctaLabel: string;
  defaultDemoKey: 'asha' | 'ramesh' | 'suresh';
  demoKeys: Array<'asha' | 'kavya' | 'ramesh' | 'suresh'>;
  icon: React.ComponentType<{ className?: string }>;
}

const PORTAL_TABS: PortalTabMeta[] = [
  {
    id: 'LEARNER',
    label: 'Student Learning',
    heading: 'Student Sign In',
    subtitle: 'Access your individual curriculum, textbooks, and STEM laboratory',
    ctaLabel: 'Enter Learning Dashboard',
    defaultDemoKey: 'asha',
    demoKeys: ['asha', 'kavya'],
    icon: GraduationCap,
  },
  {
    id: 'ADULT_WORKER',
    label: 'Applying for Employment',
    heading: 'Worker Employment Sign In',
    subtitle: 'Access your Kaushal Skill Passport, Work Lens tasks, and local jobs',
    ctaLabel: 'Open Skill Passport',
    defaultDemoKey: 'ramesh',
    demoKeys: ['ramesh'],
    icon: Briefcase,
  },
  {
    id: 'EMPLOYER',
    label: 'Employer Login',
    heading: 'Employer Portal Sign In',
    subtitle: 'Post local vacancies, inspect verified proof packets, and hire skilled workers',
    ctaLabel: 'Open Employer Portal',
    defaultDemoKey: 'suresh',
    demoKeys: ['suresh'],
    icon: Building2,
  },
];

function resolveInitialPortal(rawParam: string | null): AccountPortalType {
  if (rawParam === 'ADULT_WORKER' || rawParam === 'worker') return 'ADULT_WORKER';
  if (rawParam === 'EMPLOYER' || rawParam === 'employer') return 'EMPLOYER';
  return 'LEARNER';
}

export const SigninPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPortal = resolveInitialPortal(searchParams.get('portal'));
  const initialTab = PORTAL_TABS.find((t) => t.id === initialPortal) ?? PORTAL_TABS[0];

  const [activePortal, setActivePortal] = useState<AccountPortalType>(initialPortal);
  const [email, setEmail] = useState<string>(DEMO_PROFILES[initialTab.defaultDemoKey].email);
  const [password, setPassword] = useState<string>(DEMO_PROFILES[initialTab.defaultDemoKey].passwordHint);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const currentTab = PORTAL_TABS.find((t) => t.id === activePortal) ?? PORTAL_TABS[0];
  const HeaderIcon = currentTab.icon;

  const handlePortalChange = (portalId: AccountPortalType) => {
    setActivePortal(portalId);
    const tab = PORTAL_TABS.find((t) => t.id === portalId) ?? PORTAL_TABS[0];
    const demo = DEMO_PROFILES[tab.defaultDemoKey];
    setEmail(demo.email);
    setPassword(demo.passwordHint);
    setAuthError(null);
  };

  const fillCredentials = (profileKey: 'asha' | 'kavya' | 'ramesh' | 'suresh') => {
    const profile = DEMO_PROFILES[profileKey];
    setEmail(profile.email);
    setPassword(profile.passwordHint);
    if (profile.accountType) {
      setActivePortal(profile.accountType);
    }
    setAuthError(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);

    const matched = Object.values(DEMO_PROFILES).find(
      (p) => p.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (matched) {
      setDemoSession(matched);
      setIsLoading(false);
      navigate(getPortalRouteForAccountType(matched.accountType ?? activePortal));
      return;
    }

    try {
      const { profile } = await signInStudent(email, password, activePortal);
      navigate(getPortalRouteForAccountType(profile.accountType ?? activePortal));
    } catch (err: any) {
      console.error('Sign in error:', err);
      if (err.message?.includes('Invalid login credentials') || err.message?.includes('Email not confirmed')) {
        setAuthError(
          err.message?.includes('Email not confirmed')
            ? 'Your email address has not been confirmed yet. Please verify your email or contact support.'
            : 'Invalid login credentials. Please check your email and password, or register below.'
        );
      } else {
        setAuthError(err.message || 'Unable to sign in. Please verify your internet connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#FBFAF9] flex items-center justify-center p-4 sm:p-6 py-12">
      <div className="max-w-lg w-full bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] p-7 sm:p-9 shadow-soft-sm">
        {/* 3-Tab Portal Segmented Control */}
        <div
          role="tablist"
          aria-label="Portal selection"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] mb-6"
        >
          {PORTAL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = tab.id === activePortal;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handlePortalChange(tab.id)}
                className={`px-2.5 py-2.5 rounded-xl text-[11px] font-bold transition-all flex flex-col items-center justify-center gap-1 text-center cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFFFFF] text-[#352F2A] shadow-soft-sm border border-[#FFD9B8]'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-[#FA9C4D]' : 'text-[#9E9B97]'}`} />
                <span className="leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#FFEEDD] text-[#FA9C4D] flex items-center justify-center mx-auto mb-3 shadow-soft-sm">
            <HeaderIcon className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#352F2A] tracking-tight">{currentTab.heading}</h1>
          <p className="text-xs text-[#636160] mt-1 font-medium">{currentTab.subtitle}</p>
        </div>

        {/* Error Alert Banner */}
        {authError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs text-[#E5484D] flex items-start gap-2.5 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-tight">{authError}</div>
          </div>
        )}

        {/* Demo Credentials Quick-Fill Cards */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-bold text-[#9E9B97] uppercase tracking-wider">
            <span>One-Click Demo Profiles</span>
            <span className="text-[#FA9C4D]">Instant Access</span>
          </div>

          {currentTab.demoKeys.map((key) => {
            const profile = DEMO_PROFILES[key];
            const isSelected = email.trim().toLowerCase() === profile.email.toLowerCase();
            const descriptor =
              profile.accountType === 'LEARNER'
                ? `${profile.name} (${profile.boardId === 'CBSE' ? 'CBSE' : 'KTBS'} Class ${profile.grade})`
                : profile.accountType === 'ADULT_WORKER'
                  ? `${profile.name} (${profile.town}, ${profile.district} — Worker)`
                  : `${profile.name} (${profile.town}, ${profile.district} — Employer)`;

            return (
              <button
                key={key}
                type="button"
                onClick={() => fillCredentials(key)}
                className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'border-[#FA9C4D] bg-[#FFEEDD]/60 shadow-soft-sm'
                    : 'border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF]'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-[#352F2A]">{descriptor}</div>
                  <div className="text-[11px] text-[#636160] font-mono mt-0.5">{profile.email}</div>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#FA9C4D]" />}
              </button>
            );
          })}
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9E9B97] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@example.com"
                className="w-full pl-10 pr-3 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] placeholder-[#9E9B97] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#352F2A] mb-1.5">Account Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9E9B97] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] placeholder-[#9E9B97] focus:outline-none focus:border-[#FA9C4D] focus:bg-[#FFFFFF] transition-all font-mono"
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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-bold shadow-orange-glow transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <span>Signing in...</span>
            ) : (
              <>
                <span>{currentTab.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#636160]">
          Don&apos;t have an account yet?{' '}
          <Link to={`/signup?portal=${activePortal}`} className="font-bold text-[#FA9C4D] hover:underline">
            Register New Account
          </Link>
        </div>
      </div>
    </div>
  );
};
