import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, X } from 'lucide-react';
import { confirmJobPosting, createJobPosting, parseJobFromText } from '../../services/kaushalApi';
import {
  CompensationUnit, EmployerAccountDTO, JobPostingDTO, ParsedJobDraftDTO, ProvenanceState, SupportedLanguage,
} from '../../types';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => SpeechRecognitionLike;
type ModalStep =
  | { kind: 'input' }
  | { kind: 'review'; draft: ParsedJobDraftDTO; requiredSkillsText: string; preferredSkillsText: string; durationDaysText: string };

export interface PostJobModalProps {
  isOpen: boolean;
  employer: EmployerAccountDTO | null;
  accountId: string;
  defaultDistrict: string;
  defaultTown: string;
  preferredLanguage: SupportedLanguage;
  onClose: () => void;
  onJobCreated: (createdJob: JobPostingDTO, preferredSkillCodes?: string[]) => void;
}

const TRADE_SUGGESTIONS = ['GENERAL', 'ELECTRICAL', 'PLUMBING', 'SOLAR', 'CARPENTRY', 'MASONRY', 'TAILORING', 'WELDING', 'AGRI_TECH'] as const;
const FIELD_CLASS = 'w-full px-3 py-2 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]';
const parseCommaList = (raw: string): string[] => raw.split(',').map((s) => s.trim()).filter(Boolean);

const Field: React.FC<{ label: string; className?: string; children: React.ReactNode }> = ({ label, className = '', children }) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-[#352F2A] mb-1">{label}</label>
    {children}
  </div>
);

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  const candidate = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  return typeof candidate === 'function' ? (candidate as SpeechCtor) : null;
}

function appendDurationToDescription(description: string, durationDaysText: string): string {
  const days = durationDaysText.trim() ? Number(durationDaysText) : NaN;
  if (!Number.isFinite(days) || days <= 0 || description.includes('Duration:')) return description;
  return `${description}${description.endsWith('.') ? ' ' : '. '}Duration: ${Math.round(days)} days.`;
}

/**
 * Two-step modal to dictate/describe a vacancy and confirm structured job details before publishing.
 */
export const PostJobModal: React.FC<PostJobModalProps> = ({
  isOpen, employer, accountId, defaultDistrict, defaultTown, preferredLanguage, onClose, onJobCreated,
}) => {
  const [step, setStep] = useState<ModalStep>({ kind: 'input' });
  const [vacancyText, setVacancyText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const stopListening = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      setStep({ kind: 'input' });
      setVacancyText('');
      setErrorMessage(null);
      setIsParsing(false);
      setIsPublishing(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !isPublishing) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); stopListening(); };
  }, [isOpen, isPublishing, onClose]);

  if (!isOpen) return null;

  const district = employer?.district || defaultDistrict;
  const town = employer?.town || defaultTown;

  const handleToggleMic = () => {
    if (isListening) return stopListening();
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setErrorMessage('Voice input is unavailable in this browser. Type your job details instead.');
      return;
    }
    setErrorMessage(null);
    const recognition = new SpeechCtor();
    recognition.lang = preferredLanguage === 'kn' ? 'kn-IN' : preferredLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) setVacancyText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleParseDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = vacancyText.trim();
    if (!trimmed) return;
    stopListening();
    setIsParsing(true);
    setErrorMessage(null);
    try {
      const draft = await parseJobFromText({ text: trimmed, district, town, preferredLanguage });
      setStep({
        kind: 'review', draft, requiredSkillsText: draft.requiredSkillCodes.join(', '),
        preferredSkillsText: draft.preferredSkillCodes.join(', '), durationDaysText: '',
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to parse job details.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleEnterManual = () => {
    stopListening();
    setErrorMessage(null);
    setStep({
      kind: 'review',
      draft: {
        title: '', description: vacancyText.trim(), tradeCode: 'GENERAL', requiredSkillCodes: [],
        preferredSkillCodes: [], minimumProvenance: 'ASSESSOR_VERIFIED', district, town,
        compensationUnit: 'DAILY', openingsCount: 1, preferredLanguage,
      },
      requiredSkillsText: '', preferredSkillsText: '', durationDaysText: '',
    });
  };

  const updateDraft = (patch: Partial<ParsedJobDraftDTO>) =>
    setStep((prev) => (prev.kind === 'review' ? { ...prev, draft: { ...prev.draft, ...patch } } : prev));
  const updateReviewField = (patch: Partial<Extract<ModalStep, { kind: 'review' }>>) =>
    setStep((prev) => (prev.kind === 'review' ? { ...prev, ...patch } : prev));

  const handlePublishJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step.kind !== 'review') return;
    if (!employer) {
      setErrorMessage('Employer profile is still loading. Try again in a moment.');
      return;
    }
    const { draft, requiredSkillsText, preferredSkillsText, durationDaysText } = step;
    const requiredSkillCodes = parseCommaList(requiredSkillsText);
    const preferredSkillCodes = parseCommaList(preferredSkillsText);
    const commonFields = {
      title: draft.title.trim(),
      description: appendDurationToDescription((draft.description || draft.title).trim(), durationDaysText),
      requiredSkillCodes,
      minimumProvenance: draft.minimumProvenance,
      district: draft.district.trim(),
      town: draft.town.trim(),
      openingsCount: draft.openingsCount,
    };

    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const created = await createJobPosting({
        ...commonFields, employerAccountId: employer.id, accountId,
        tradeCode: draft.tradeCode.trim() || 'GENERAL', compensationMinInr: draft.compensationMinInr,
        compensationMaxInr: draft.compensationMaxInr, compensationUnit: draft.compensationUnit,
        preferredLanguage: draft.preferredLanguage ?? preferredLanguage, status: 'DRAFT',
      });
      const confirmed = await confirmJobPosting(created.id, commonFields);
      onJobCreated(confirmed, preferredSkillCodes);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to publish job posting.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#231F1C]/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !isPublishing && onClose()}>
      <div
        role="dialog" aria-modal="true" aria-labelledby="post-job-modal-title" onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-6 shadow-soft-lg space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="post-job-modal-title" className="text-base font-bold text-[#352F2A]">
              {step.kind === 'input' ? 'Post a Job' : 'Confirm Job Details'}
            </h2>
            <p className="text-xs text-[#636160] mt-0.5">
              {step.kind === 'input' ? 'Speak or type your requirement to extract structured vacancy details.' : 'Review and edit extracted fields before publishing.'}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={isPublishing} aria-label="Close post job modal" className="p-1.5 rounded-lg hover:bg-[#FBFAF9] text-[#636160]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMessage && <div className="p-3 rounded-xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-medium text-[#E5484D]">{errorMessage}</div>}

        {step.kind === 'input' ? (
          <form onSubmit={handleParseDetails} className="space-y-4">
            <Field label="Job Description">
              <textarea rows={4} value={vacancyText} onChange={(e) => setVacancyText(e.target.value)} placeholder="e.g. Need 2 electricians in Maddur for two-way switch wiring and earthing test, Rs 800/day" className={FIELD_CLASS} />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleToggleMic} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${isListening ? 'bg-[#FFE2E2] border-[#FFD0D0] text-[#E5484D]' : 'bg-[#FFFFFF] border-[#EFECE6] hover:bg-[#FAF5EF] text-[#352F2A]'}`}>
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#FA9C4D]" />}
                  <span>{isListening ? 'Stop Mic' : 'Voice Input'}</span>
                </button>
                <button type="button" onClick={handleEnterManual} className="px-3 py-2 rounded-xl text-xs font-medium text-[#636160] hover:text-[#352F2A] hover:bg-[#FBFAF9]">Fill manually</button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-xl border border-[#EFECE6] text-xs font-medium text-[#636160] hover:bg-[#FBFAF9]">Cancel</button>
                <button type="submit" disabled={isParsing || !vacancyText.trim()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-semibold transition-colors">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isParsing ? 'Parsing...' : 'Parse Details'}</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePublishJob} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Field label="Job Title" className="sm:col-span-2">
                <input type="text" required value={step.draft.title} onChange={(e) => updateDraft({ title: e.target.value })} placeholder="e.g. Site Electrician — Switchboard & Earthing" className={FIELD_CLASS} />
              </Field>
              <Field label="Trade">
                <input type="text" required list="kaushal-trade-options" value={step.draft.tradeCode} onChange={(e) => updateDraft({ tradeCode: e.target.value })} className={`${FIELD_CLASS} font-mono`} />
                <datalist id="kaushal-trade-options">{TRADE_SUGGESTIONS.map((code) => <option key={code} value={code} />)}</datalist>
              </Field>
              <Field label="Minimum Verification">
                <select value={step.draft.minimumProvenance} onChange={(e) => updateDraft({ minimumProvenance: e.target.value as ProvenanceState })} className={FIELD_CLASS}>
                  <option value="ASSESSOR_VERIFIED">Assessor Verified</option>
                  <option value="EMPLOYER_CONFIRMED">Employer Confirmed</option>
                  <option value="SELF_CLAIMED">Self-Claimed</option>
                </select>
              </Field>
              <Field label="Town"><input type="text" required value={step.draft.town} onChange={(e) => updateDraft({ town: e.target.value })} className={FIELD_CLASS} /></Field>
              <Field label="District"><input type="text" required value={step.draft.district} onChange={(e) => updateDraft({ district: e.target.value })} className={FIELD_CLASS} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Min Pay (₹)"><input type="number" min={0} value={step.draft.compensationMinInr ?? ''} onChange={(e) => updateDraft({ compensationMinInr: e.target.value ? Number(e.target.value) : undefined })} className={FIELD_CLASS} /></Field>
                <Field label="Max Pay (₹)"><input type="number" min={0} value={step.draft.compensationMaxInr ?? ''} onChange={(e) => updateDraft({ compensationMaxInr: e.target.value ? Number(e.target.value) : undefined })} className={FIELD_CLASS} /></Field>
              </div>
              <Field label="Compensation Unit">
                <select value={step.draft.compensationUnit || 'DAILY'} onChange={(e) => updateDraft({ compensationUnit: e.target.value as CompensationUnit })} className={FIELD_CLASS}>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="FIXED_TASK">Fixed Task</option>
                </select>
              </Field>
              <Field label="Duration Days (Optional)"><input type="number" min={1} placeholder="e.g. 15" value={step.durationDaysText} onChange={(e) => updateReviewField({ durationDaysText: e.target.value })} className={FIELD_CLASS} /></Field>
              <Field label="Openings"><input type="number" min={1} value={step.draft.openingsCount} onChange={(e) => updateDraft({ openingsCount: Math.max(1, Number(e.target.value) || 1) })} className={FIELD_CLASS} /></Field>
              <Field label="Mandatory Skills (comma-separated)"><input type="text" value={step.requiredSkillsText} onChange={(e) => updateReviewField({ requiredSkillsText: e.target.value })} placeholder="e.g. elec-two-way-switch-training-board" className={`${FIELD_CLASS} font-mono`} /></Field>
              <Field label="Preferred Skills (comma-separated)"><input type="text" value={step.preferredSkillsText} onChange={(e) => updateReviewField({ preferredSkillsText: e.target.value })} placeholder="e.g. elec-earthing-testing" className={`${FIELD_CLASS} font-mono`} /></Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFECE6]">
              <button type="button" onClick={() => setStep({ kind: 'input' })} disabled={isPublishing} className="px-3 py-2 rounded-xl text-xs font-medium text-[#636160] hover:text-[#352F2A] hover:bg-[#FBFAF9]">Back to description</button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} disabled={isPublishing} className="px-3.5 py-2 rounded-xl border border-[#EFECE6] text-xs font-medium text-[#636160] hover:bg-[#FBFAF9]">Cancel</button>
                <button type="submit" disabled={isPublishing || !step.draft.title.trim()} className="px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-semibold transition-colors">
                  {isPublishing ? 'Publishing...' : 'Publish Job'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
