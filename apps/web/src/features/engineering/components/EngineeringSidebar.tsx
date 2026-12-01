import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Layers,
  BookOpen,
  BookMarked,
  FlaskConical,
  FileText,
  ClipboardCheck,
  BarChart3,
  UserCog,
  LogOut,
} from 'lucide-react';
import { signOutStudent } from '../../../services/supabase';
import type { DemoProfile } from '../../../types';

interface EngineeringSidebarProps {
  profile: DemoProfile;
  onNavigate?: () => void;
}

export const EngineeringSidebar: React.FC<EngineeringSidebarProps> = ({
  profile,
  onNavigate,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const branchSlug = profile.engineeringBranchId || 'cse';

  const navItems = [
    {
      label: 'Overview',
      path: '/engineering',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: 'My Branch',
      path: `/engineering/branches/${branchSlug}`,
      icon: Cpu,
    },
    {
      label: 'Semesters',
      path: '/engineering/semesters',
      icon: Layers,
    },
    {
      label: 'Subjects',
      path: '/engineering/subjects',
      icon: BookOpen,
    },
    {
      label: 'Study Resources',
      path: '/engineering/resources',
      icon: BookMarked,
    },
    {
      label: 'Practical Labs',
      path: '/engineering/labs',
      icon: FlaskConical,
    },
    {
      label: 'Assignments',
      path: '/engineering/assignments',
      icon: FileText,
    },
    {
      label: 'Assessments',
      path: '/engineering/assessments',
      icon: ClipboardCheck,
    },
    {
      label: 'My Progress',
      path: '/engineering/progress',
      icon: BarChart3,
    },
    {
      label: 'Profile and Settings',
      path: '/engineering/profile',
      icon: UserCog,
    },
  ];

  const handleLogout = async () => {
    await signOutStudent();
    navigate('/');
  };

  return (
    <aside className="w-64 bg-[#FBFAF9] border-r border-[#EFECE6] flex flex-col justify-between p-5 shrink-0 min-h-screen">
      <div>
        {/* Brand Header */}
        <Link to="/engineering" onClick={onNavigate} className="flex items-center gap-2 mb-7 px-2">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-xl tracking-tight text-[#352F2A]">
              Gaon<span className="text-[#FA9C4D]">Labs</span>
            </span>
            <div className="w-2 h-2 rounded-full bg-[#FA9C4D]" />
          </div>
          <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-[#FAF5EF] text-[#D47220] border border-[#FFD9B8]">
            Engineering
          </span>
        </Link>

        {/* Engineering Navigation (Strictly 10 Dedicated Items) */}
        <nav aria-label="Engineering sidebar" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname === item.path ||
                location.pathname.startsWith(item.path + '/');

            return (
              <Link
                key={item.label}
                to={item.path}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#352F2A] shadow-soft-sm border border-[#FFD9B8]'
                    : 'text-[#636160] hover:text-[#352F2A] hover:bg-[#F8F4EE]/70'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#FA9C4D]' : 'text-[#9E9B97]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Student Academic Profile Card & Sign Out */}
      <div className="space-y-3 pt-5 border-t border-[#EFECE6]">
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#EFECE6] shadow-soft-sm space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#9E9B97]">
            Undergraduate Profile
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#FFEEDD] border border-[#FFD9B8] flex items-center justify-center text-[#D47220] font-extrabold text-xs shrink-0">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[#352F2A] truncate">{profile.name}</div>
              <div className="text-[11px] text-[#636160] truncate">
                {profile.engineeringBranchName || profile.engineeringBranchId?.toUpperCase() || 'Engineering'} • Sem{' '}
                {profile.currentSemester || 1}
              </div>
            </div>
          </div>
          {profile.universityName && (
            <div className="text-[10px] text-[#636160] pt-1.5 border-t border-[#EFECE6] truncate">
              {profile.universityName}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#636160] hover:text-[#352F2A] hover:bg-[#F8F4EE]/70 transition-colors"
        >
          <LogOut className="w-4 h-4 text-[#9E9B97]" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
