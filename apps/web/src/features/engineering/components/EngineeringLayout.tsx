import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronRight, GraduationCap, Menu, X, ArrowLeft } from 'lucide-react';
import {
  getDemoSession,
  getPortalRouteForProfile,
  isEngineeringStudentProfile,
} from '../../../services/demoAuth';
import { getActiveStudentSession } from '../../../services/supabase';
import { cleanupAshaEngineeringArtifacts } from '../services/engineeringStorage';
import { EngineeringSidebar } from './EngineeringSidebar';
import type { DemoProfile } from '../../../types';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface EngineeringLayoutProps {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  backTo?: { label: string; path: string };
  fullWidth?: boolean;
  defaultSidebarCollapsed?: boolean;
  children: React.ReactNode;
}

export const EngineeringLayout: React.FC<EngineeringLayoutProps> = ({
  breadcrumbs,
  title,
  subtitle,
  headerRight,
  backTo,
  fullWidth = false,
  defaultSidebarCollapsed = false,
  children,
}) => {
  const [profile, setProfile] = useState<DemoProfile | null>(() => getDemoSession());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(!defaultSidebarCollapsed);

  useEffect(() => {
    cleanupAshaEngineeringArtifacts();
    getActiveStudentSession().then((active) => {
      if (active) setProfile(active);
    });
  }, []);

  if (!profile) {
    return <Navigate to="/signin" replace />;
  }

  if (!isEngineeringStudentProfile(profile)) {
    return <Navigate to={getPortalRouteForProfile(profile)} replace />;
  }

  return (
    <div className="min-h-screen flex bg-[#FBFAF9] text-[#352F2A]">
      {/* Desktop Dedicated Engineering Sidebar */}
      {desktopSidebarOpen && (
        <div className="hidden lg:block shrink-0">
          <EngineeringSidebar profile={profile} />
        </div>
      )}

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#352F2A]/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 max-w-[270px] w-full bg-[#FBFAF9] h-full overflow-y-auto shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#FFFFFF] border border-[#EFECE6] text-[#636160]"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
            <EngineeringSidebar profile={profile} onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Engineering Header Bar */}
        <header className="bg-[#FBFAF9] border-b border-[#EFECE6] px-4 sm:px-6 lg:px-8 py-4">
          <div className={`${fullWidth ? 'max-w-[1600px]' : 'max-w-6xl'} mx-auto space-y-2.5`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] text-[#352F2A]"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen((v) => !v)}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6] hover:bg-[#FAF5EF] text-[11px] font-bold text-[#352F2A]"
                  aria-label="Toggle engineering navigation sidebar"
                >
                  <Menu className="w-3.5 h-3.5 text-[#FA9C4D]" />
                  <span>{desktopSidebarOpen ? 'Hide Menu' : 'Menu'}</span>
                </button>

                {/* Breadcrumbs */}
                <nav
                  aria-label="Engineering breadcrumb"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#636160] flex-wrap"
                >
                  <Link
                    to="/engineering"
                    className="hover:text-[#FA9C4D] transition-colors text-[#9E9B97]"
                  >
                    Engineering
                  </Link>
                  {breadcrumbs.map((crumb, idx) => (
                    <React.Fragment key={`${crumb.label}-${idx}`}>
                      <ChevronRight className="w-3.5 h-3.5 text-[#D0CCC6] shrink-0" />
                      {crumb.to ? (
                        <Link
                          to={crumb.to}
                          className="hover:text-[#FA9C4D] transition-colors truncate max-w-[180px]"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="text-[#352F2A] font-bold truncate max-w-[220px]">
                          {crumb.label}
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              </div>

              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF5EF] text-[#D47220] border border-[#FFD9B8]">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>
                    {profile.engineeringBranchId?.toUpperCase() || 'ENG'} • Sem{' '}
                    {profile.currentSemester || 1}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="min-w-0">
                {backTo && (
                  <Link
                    to={backTo.path}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FA9C4D] hover:text-[#D47220] mb-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{backTo.label}</span>
                  </Link>
                )}
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#352F2A] tracking-tight leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#636160] mt-1 max-w-3xl leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
              {headerRight && <div className="shrink-0">{headerRight}</div>}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className={`${fullWidth ? 'max-w-[1600px]' : 'max-w-6xl'} mx-auto space-y-6`}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
