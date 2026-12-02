import React, { useState } from 'react';
import { Plus, Video, Wrench } from 'lucide-react';
import { EvidenceAssetDTO, SkillClaimDTO } from '../../types';
import { formatShortDate, ProvenanceBadge, VideoCaptureSourcePill, VideoVerificationBadge } from '../kaushalUi';

const TRADE_CATEGORY_OPTIONS = [
  { code: 'GENERAL', name: 'General / Custom' },
  { code: 'ELECTRICAL', name: 'Electrical' },
  { code: 'PLUMBING', name: 'Plumbing' },
  { code: 'SOLAR', name: 'Solar PV' },
  { code: 'CARPENTRY', name: 'Carpentry' },
  { code: 'MASONRY', name: 'Masonry' },
  { code: 'TAILORING', name: 'Tailoring & Apparel' },
  { code: 'WELDING', name: 'Welding & Fabrication' },
  { code: 'AGRI_TECH', name: 'Agriculture Equipment' },
] as const;

const FIELD_CLASS =
  'w-full px-3 py-2 text-sm bg-[#FBFAF9] border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]';

export interface CreateSkillClaimInput {
  skillTitle: string;
  tradeCode?: string;
  tradeName?: string;
  selfDeclaredYears?: number;
  selfDescription?: string;
}

export interface WorkerSkillsPanelProps {
  claims: SkillClaimDTO[];
  isFormOpen: boolean;
  onToggleForm: (open: boolean) => void;
  onCreateClaim: (input: CreateSkillClaimInput) => Promise<boolean>;
  onAddVideoProof: (claim: SkillClaimDTO) => void;
  localPreviewUrls?: Record<string, string>;
}

const getAssetPlaybackUrl = (asset: EvidenceAssetDTO): string | undefined =>
  'playbackUrl' in asset && typeof asset.playbackUrl === 'string' && asset.playbackUrl ? asset.playbackUrl : undefined;

/**
 * Displays worker-declared skills, inline skill entry, and attached video proofs.
 */
export const WorkerSkillsPanel: React.FC<WorkerSkillsPanelProps> = ({
  claims,
  isFormOpen,
  onToggleForm,
  onCreateClaim,
  onAddVideoProof,
  localPreviewUrls = {},
}) => {
  const [skillTitle, setSkillTitle] = useState('');
  const [tradeCode, setTradeCode] = useState('GENERAL');
  const [yearsText, setYearsText] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [brokenVideoIds, setBrokenVideoIds] = useState<Record<string, boolean>>({});

  const resetForm = () => {
    setSkillTitle('');
    setTradeCode('GENERAL');
    setYearsText('');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = skillTitle.trim();
    if (!trimmedTitle) return;

    const selectedTrade = TRADE_CATEGORY_OPTIONS.find((opt) => opt.code === tradeCode) ?? TRADE_CATEGORY_OPTIONS[0];
    const parsedYears = yearsText.trim() ? Number(yearsText) : undefined;
    const validYears =
      parsedYears !== undefined && Number.isFinite(parsedYears) && parsedYears >= 0 ? parsedYears : undefined;

    setIsSubmitting(true);
    try {
      const ok = await onCreateClaim({
        skillTitle: trimmedTitle,
        tradeCode: selectedTrade.code === 'GENERAL' ? undefined : selectedTrade.code,
        tradeName: selectedTrade.code === 'GENERAL' ? undefined : selectedTrade.name,
        selfDeclaredYears: validYears,
        selfDescription: notes.trim() || undefined,
      });
      if (ok) {
        resetForm();
        onToggleForm(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#352F2A]">Skills & Video Proof</h2>
          <p className="text-xs text-[#636160] mt-0.5">Add skills you perform and attach video demonstrations.</p>
        </div>
        <button
          type="button"
          onClick={() => onToggleForm(!isFormOpen)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isFormOpen ? 'Close Form' : 'Add Skill'}</span>
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#352F2A] mb-1">Skill Name</label>
              <input
                type="text"
                required
                value={skillTitle}
                onChange={(e) => setSkillTitle(e.target.value)}
                placeholder="e.g. Solar Water Pump Wiring, Tailoring, Bricklaying"
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#352F2A] mb-1">Category / Trade (Optional)</label>
              <select value={tradeCode} onChange={(e) => setTradeCode(e.target.value)} className={FIELD_CLASS}>
                {TRADE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>{opt.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#352F2A] mb-1">Years of Experience (Optional)</label>
              <input
                type="number"
                min={0}
                max={60}
                value={yearsText}
                onChange={(e) => setYearsText(e.target.value)}
                placeholder="e.g. 2"
                className={FIELD_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#352F2A] mb-1">Practical Notes (Optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tools used, work performed, and safety checks."
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { resetForm(); onToggleForm(false); }}
              className="px-3.5 py-2 rounded-xl border border-[#EFECE6] text-xs font-medium text-[#636160] hover:bg-[#FBFAF9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !skillTitle.trim()}
              className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              {isSubmitting ? 'Saving...' : 'Save Skill'}
            </button>
          </div>
        </form>
      )}

      {claims.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {claims.map((claim) => {
            const proofVideos = claim.proofVideos ?? [];
            const yearsLabel =
              claim.selfDeclaredYears !== undefined
                ? `${claim.selfDeclaredYears} yr${claim.selfDeclaredYears === 1 ? '' : 's'}`
                : null;

            return (
              <div key={claim.id} className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#352F2A]">{claim.skillTitle}</h3>
                      <div className="text-xs text-[#636160] mt-0.5">
                        {claim.tradeName}{yearsLabel ? ` · ${yearsLabel}` : ''}
                      </div>
                    </div>
                    <ProvenanceBadge state={claim.provenanceState} className="shrink-0" />
                  </div>

                  {claim.selfDescription && <p className="text-xs text-[#636160] leading-relaxed">{claim.selfDescription}</p>}

                  {proofVideos.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-[#EFECE6]">
                      <div className="text-[11px] font-semibold text-[#636160]">Video Proofs ({proofVideos.length})</div>
                      {proofVideos.map((video) => {
                        const playbackUrl = localPreviewUrls[video.id] ?? getAssetPlaybackUrl(video);
                        const canPlay = Boolean(playbackUrl && !brokenVideoIds[video.id]);
                        return (
                          <div key={video.id} className="p-3 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2">
                            {video.verificationReport ? (
                              <VideoVerificationBadge report={video.verificationReport} captureSource={video.captureSource} showDetails />
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <VideoCaptureSourcePill source={video.captureSource ?? 'FILE_UPLOAD'} />
                                <span className="text-[#636160]">{video.syncState}</span>
                              </div>
                            )}
                            {canPlay && (
                              <video
                                controls
                                preload="metadata"
                                src={playbackUrl}
                                onError={() => setBrokenVideoIds((p) => ({ ...p, [video.id]: true }))}
                                className="w-full rounded-lg bg-black max-h-44"
                              />
                            )}
                            <div className="flex items-center justify-between text-[11px] text-[#636160]">
                              <span>{video.durationSec !== undefined ? `${video.durationSec.toFixed(1)}s` : 'Video clip'}</span>
                              <span>{formatShortDate(video.uploadedAt ?? video.createdAt)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#636160]">
                    {proofVideos.length === 0 ? 'No video proof attached' : `${proofVideos.length} proof${proofVideos.length === 1 ? '' : 's'} attached`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddVideoProof(claim)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-semibold transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Add Video Proof</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#EFECE6] rounded-2xl p-8 text-center space-y-2">
          <Wrench className="w-6 h-6 text-[#9E9B97] mx-auto" />
          <div className="text-sm font-semibold text-[#352F2A]">No claimed skills yet</div>
          <p className="text-xs text-[#636160]">Add a skill you perform and attach video proof.</p>
        </div>
      )}
    </div>
  );
};
