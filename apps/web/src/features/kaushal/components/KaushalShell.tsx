import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { signOutStudent } from '../../../services/supabase';
import { KaushalSessionIdentity } from './kaushalUi';

export interface KaushalNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

export interface KaushalShellProps {
  roleLabel: string;
  navItems: KaushalNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  identity: KaushalSessionIdentity;
  syncStatusBadge?: React.ReactNode;
  headerTitle: string;
  headerSubtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const NavButton: React.FC<{
  item: KaushalNavItem;
  isActive: boolean;
  variant: 'sidebar' | 'mobile';
  onSelect: (id: string) => void;
}> = ({ item, isActive, variant, onSelect }) => {
  const Icon = item.icon;
  const isSidebar = variant === 'sidebar';

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      aria-current={isActive ? 'page' : undefined}
      className={
        isSidebar
          ? `w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              isActive
                ? 'bg-[#FFF6EE] text-[#D47220] font-semibold'
                : 'text-[#636160] font-medium hover:text-[#352F2A] hover:bg-[#FBFAF9]'
            }`
          : `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors ${
              isActive
                ? 'bg-[#FFF6EE] text-[#D47220] font-semibold'
                : 'text-[#636160] font-medium hover:text-[#352F2A] hover:bg-[#FBFAF9]'
            }`
      }
    >
      <span className="flex items-center gap-2 min-w-0">
        <Icon
          className={`${isSidebar ? 'w-4 h-4' : 'w-3.5 h-3.5'} shrink-0 ${
            isActive ? 'text-[#D47220]' : 'text-[#9E9B97]'
          }`}
        />
        <span className="truncate">{item.label}</span>
      </span>
      {item.count !== undefined && (
        <span
          className={`px-1.5 py-0.5 rounded-md text-[11px] font-medium tabular-nums shrink-0 ${
            isActive ? 'bg-[#FFE8D2] text-[#D47220]' : 'bg-[#F5F2EC] text-[#636160]'
          }`}
        >
          {item.count}
        </span>
      )}
    </button>
  );
};

/**
 * Shared workspace shell for GaonLab Kaushal worker and employer portals.
 */
export const KaushalShell: React.FC<KaushalShellProps> = ({
  roleLabel,
  navItems,
  activeTab,
  onTabChange,
  identity,
  syncStatusBadge,
  headerTitle,
  headerSubtitle,
  headerActions,
  children,
}) => {
  const navigate = useNavigate();
  const initials = getInitials(identity.displayName);
  const locationLabel = [identity.town, identity.district].filter(Boolean).join(', ');

  const handleSignOut = async () => {
    try {
      await signOutStudent();
    } finally {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFAF9] flex flex-col md:flex-row text-[#352F2A] antialiased">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 bg-white border-r border-[#EFECE6] flex-col justify-between min-h-screen sticky top-0 h-screen">
        <div className="p-4 flex flex-col min-h-0 overflow-y-auto">
          <Link to="/" className="flex items-center gap-2 px-2 py-1.5 mb-5">
            <span className="font-extrabold text-xl tracking-tight text-[#352F2A]">
              Gaon<span className="text-[#FA9C4D]">Labs</span>
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#FFF6EE] text-[#D47220] border border-[#FFD9B8]">
              {roleLabel}
            </span>
          </Link>

          <nav aria-label={`${roleLabel} navigation`} className="space-y-1">
            {navItems.map((item) => (
              <NavButton
                key={item.id}
                item={item}
                isActive={item.id === activeTab}
                variant="sidebar"
                onSelect={onTabChange}
              />
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-[#EFECE6] space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-8 h-8 rounded-full bg-[#FFF6EE] border border-[#FFD9B8] flex items-center justify-center text-[#D47220] text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#352F2A] truncate">
                {identity.displayName}
              </div>
              {locationLabel && (
                <div className="text-xs text-[#636160] truncate">{locationLabel}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#636160] hover:text-[#352F2A] hover:bg-[#FBFAF9] border border-[#EFECE6] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-[#9E9B97] shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Top Bar */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-[#EFECE6]">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold text-lg tracking-tight text-[#352F2A]">
              Gaon<span className="text-[#FA9C4D]">Labs</span>
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#FFF6EE] text-[#D47220] border border-[#FFD9B8] shrink-0">
              {roleLabel}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#636160] hover:text-[#352F2A] border border-[#EFECE6] bg-[#FBFAF9] shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-[#9E9B97]" />
            <span>Sign Out</span>
          </button>
        </div>

        <nav
          aria-label={`${roleLabel} navigation`}
          className="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto"
        >
          {navItems.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              isActive={item.id === activeTab}
              variant="mobile"
              onSelect={onTabChange}
            />
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 bg-[#FBFAF9] min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#EFECE6] px-4 sm:px-6 py-4">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#352F2A] tracking-tight truncate">
                {headerTitle}
              </h1>
              {headerSubtitle && (
                <p className="mt-0.5 text-xs sm:text-sm text-[#636160]">{headerSubtitle}</p>
              )}
            </div>

            {(syncStatusBadge || headerActions) && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {syncStatusBadge}
                {headerActions}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">{children}</main>
      </div>
    </div>
  );
};
