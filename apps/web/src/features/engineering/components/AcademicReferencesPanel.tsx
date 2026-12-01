import React from 'react';
import { BookMarked, ExternalLink } from 'lucide-react';
import type { AcademicReference } from '../types/engineering';
import { VerificationBadge } from './ProgressBadge';

interface AcademicReferencesPanelProps {
  references: AcademicReference[];
  title?: string;
  compact?: boolean;
}

export const AcademicReferencesPanel: React.FC<AcademicReferencesPanelProps> = ({
  references,
  title = 'Academic References & Standards Alignment',
  compact = false,
}) => {
  if (!references || references.length === 0) return null;

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <BookMarked className="w-4 h-4 text-[#FA9C4D]" />
          <h3 className="text-sm font-extrabold text-[#352F2A]">{title}</h3>
        </div>
        <span className="text-[11px] font-semibold text-[#9E9B97]">
          Original GaonLabs Explanations • Public Reference Metadata
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-3`}>
        {references.map((ref) => (
          <div
            key={ref.id}
            className="rounded-xl border border-[#EFECE6] bg-[#FBFAF9] p-3.5 flex flex-col justify-between gap-2"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFEEDD] text-[#D47220]">
                  {ref.sourceOrganisation}
                </span>
                <VerificationBadge status={ref.verificationStatus} />
              </div>
              <div className="text-xs font-extrabold text-[#352F2A] leading-snug">
                {ref.sourceTitle}
              </div>
              <div className="text-[11px] text-[#636160]">
                {ref.authorOrInstitution} • {ref.editionOrYear}
              </div>
              <p className="text-[11px] text-[#636160] leading-relaxed">{ref.learningOutcome}</p>
            </div>

            <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between">
              <a
                href={ref.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FA9C4D] hover:text-[#D47220]"
              >
                <span>Open Public Reference</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
