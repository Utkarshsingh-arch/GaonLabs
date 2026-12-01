import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  LogOut,
  ArrowRight,
  Compass,
  FlaskConical,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react';
import {
  getDemoSession,
  getPortalRouteForProfile,
  isEngineeringStudentProfile,
} from '../services/demoAuth';
import { signOutStudent } from '../services/supabase';

const LANDING_SCROLL_THRESHOLD = 40;

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const session = getDemoSession();
  const isLandingPage = location.pathname === '/';
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!isLandingPage) {
      setIsScrolled(true);
      return;
    }

    const handleScroll = () => {
      setIsScrolled(window.scrollY > LANDING_SCROLL_THRESHOLD);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLandingPage]);

  // If we are inside pages that render SkillUpSidebar (dashboard, stem-lens, village-builder, engineering), let the in-app sidebar and header handle navigation
  const hasAppSidebar = ['/app/dashboard', '/app/stem-lens', '/app/village-builder', '/engineering'].some(
    (p) => location.pathname === p || location.pathname.startsWith(p + '/')
  );
  if (hasAppSidebar) {
    return null;
  }

  const handleLogout = async () => {
    await signOutStudent();
    navigate('/');
  };

  const headerPositionClass = isLandingPage
    ? `fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${isScrolled ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
    }`
    : 'sticky top-0 z-40';

  return (
    <header className={`${headerPositionClass} bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#EFECE6]`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-2xl tracking-tight text-[#352F2A]">
              Gaon<span className="text-[#FA9C4D]">Labs</span>
            </span>
            <div className="w-2 h-2 rounded-full bg-[#FA9C4D]" />
          </div>
          <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8]">
            गाँव लैब
          </span>
        </Link>

        {/* Right Navigation */}
        <div className="flex items-center gap-2 sm:gap-3">
          {session ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {session.accountType === 'ADULT_WORKER' ? (
                <>
                  <Link
                    to="/kaushal/tasks/kaushal-elec-two-way-switch"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A] hover:text-[#D47220] text-xs font-bold transition shadow-soft-sm"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Work Lens Tasks</span>
                  </Link>

                  <Link
                    to="/kaushal/assessor"
                    className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-[#EFECE6] hover:bg-[#FAF5EF] text-[#636160] hover:text-[#352F2A] text-xs font-semibold transition"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[#9E9B97]" />
                    <span>Assessor Queue</span>
                  </Link>

                  <Link
                    to={getPortalRouteForProfile(session)}
                    className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFEEDD] hover:bg-[#FFD9B8] transition-colors text-xs font-bold text-[#D47220] shadow-soft-sm"
                  >
                    <span>Skill Passport</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              ) : session.accountType === 'EMPLOYER' ? (
                <>
                  <Link
                    to="/kaushal/assessor"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A] hover:text-[#D47220] text-xs font-bold transition shadow-soft-sm"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Assessor Queue</span>
                  </Link>

                  <Link
                    to={getPortalRouteForProfile(session)}
                    className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFEEDD] hover:bg-[#FFD9B8] transition-colors text-xs font-bold text-[#D47220] shadow-soft-sm"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Employer Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              ) : isEngineeringStudentProfile(session) ? (
                <>
                  <Link
                    to="/engineering/subjects"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A] hover:text-[#D47220] text-xs font-bold transition shadow-soft-sm"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Engineering Subjects</span>
                  </Link>

                  <Link
                    to="/engineering"
                    className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFEEDD] hover:bg-[#FFD9B8] transition-colors text-xs font-bold text-[#D47220] shadow-soft-sm"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Engineering Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/app/explore"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A] hover:text-[#D47220] text-xs font-bold transition shadow-soft-sm"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Explore STEM</span>
                  </Link>

                  <Link
                    to="/app/experiments"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[#352F2A] hover:text-[#D47220] text-xs font-bold transition shadow-soft-sm"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#FA9C4D]" />
                    <span>Experiment Studio</span>
                  </Link>

                  <Link
                    to="/app/library"
                    className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-[#EFECE6] hover:bg-[#FAF5EF] text-[#636160] hover:text-[#352F2A] text-xs font-semibold transition"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#9E9B97]" />
                    <span>Book Library</span>
                  </Link>

                  <Link
                    to={getPortalRouteForProfile(session)}
                    className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFEEDD] hover:bg-[#FFD9B8] transition-colors text-xs font-bold text-[#D47220] shadow-soft-sm"
                  >
                    <span>Go to Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-[#EFECE6] hover:bg-[#FAF5EF] text-[#636160] hover:text-[#352F2A] text-xs font-semibold transition-colors"
                title="Sign out of session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/signin"
                className="px-4 py-2 text-xs font-bold text-[#636160] hover:text-[#352F2A] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold shadow-orange-glow transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sign Up</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
