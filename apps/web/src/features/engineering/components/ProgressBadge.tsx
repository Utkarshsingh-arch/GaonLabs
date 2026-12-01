import React from 'react';
import type {
  AvailabilityStatus,
  ContentStatus,
  ProgressStatus,
  VerificationStatus,
} from '../types/engineering';

export const ProgressBadge: React.FC<{ status: ProgressStatus }> = ({ status }) => {
  const styles: Record<ProgressStatus, { bg: string; text: string; label: string }> = {
    not_started: {
      bg: 'bg-[#F8F4EE] border-[#EFECE6]',
      text: 'text-[#636160]',
      label: 'Not Started',
    },
    in_progress: {
      bg: 'bg-[#FFEEDD] border-[#FFD9B8]',
      text: 'text-[#D47220]',
      label: 'In Progress',
    },
    assessment_pending: {
      bg: 'bg-[#EEF4FF] border-[#C9DDFF]',
      text: 'text-[#2463EB]',
      label: 'Assessment Pending',
    },
    completed: {
      bg: 'bg-[#CEECDA] border-[#A7DFC0]',
      text: 'text-[#246A42]',
      label: 'Completed',
    },
  };

  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${s.bg} ${s.text}`}
    >
      {s.label}
    </span>
  );
};

export const AvailabilityBadge: React.FC<{ availability: AvailabilityStatus }> = ({
  availability,
}) => {
  if (availability === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#CEECDA] text-[#246A42] border border-[#A7DFC0]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#246A42]" />
        Active Curriculum
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F4EE] text-[#636160] border border-[#EFECE6]">
      Planned / Upcoming
    </span>
  );
};

export const ContentStatusBadge: React.FC<{ status: ContentStatus }> = ({ status }) => {
  const map: Record<ContentStatus, { label: string; cls: string }> = {
    lab_implemented: {
      label: 'Interactive Lab Ready',
      cls: 'bg-[#CEECDA] text-[#246A42] border-[#A7DFC0]',
    },
    content_published: {
      label: 'Content Published',
      cls: 'bg-[#FAF5EF] text-[#D47220] border-[#FFD9B8]',
    },
    structure_created: {
      label: 'Core Notes Published',
      cls: 'bg-[#F8F4EE] text-[#636160] border-[#EFECE6]',
    },
    planned: {
      label: 'Planned',
      cls: 'bg-[#F8F4EE] text-[#9E9B97] border-[#EFECE6]',
    },
  };
  const info = map[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${info.cls}`}>
      {info.label}
    </span>
  );
};

export const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const map: Record<VerificationStatus, { label: string; cls: string }> = {
    verified: {
      label: 'Verified Source',
      cls: 'bg-[#CEECDA] text-[#246A42]',
    },
    institutional_reference: {
      label: 'Institutional Reference',
      cls: 'bg-[#EEF4FF] text-[#2463EB]',
    },
    pending_verification: {
      label: 'Pending Verification',
      cls: 'bg-[#F8F4EE] text-[#636160]',
    },
  };
  const item = map[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${item.cls}`}>
      {item.label}
    </span>
  );
};
