import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { verifyCredentialById } from '../services/kaushalApi';
import { KaushalCredentialVerificationResult } from '../types';
import { formatShortDate, ProvenanceBadge } from '../components/kaushalUi';

export const CredentialVerifyPage: React.FC = () => {
  const { credentialId = '' } = useParams<{ credentialId: string }>();
  const navigate = useNavigate();

  const [lookupInput, setLookupInput] = useState<string>(credentialId);
  const [result, setResult] = useState<KaushalCredentialVerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setLookupInput(credentialId);
    if (!credentialId) {
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    verifyCredentialById(credentialId)
      .then((res) => {
        if (active) setResult(res);
      })
      .catch((err) => {
        if (active) setErrorMessage(err instanceof Error ? err.message : 'Verification request failed');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [credentialId]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupInput.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  const verifyUrl =
    typeof window !== 'undefined' ? window.location.href : `/verify/${encodeURIComponent(credentialId)}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex-1 bg-[#FBFAF9] py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#FFEEDD] text-[#FA9C4D] flex items-center justify-center mx-auto shadow-soft-sm">
            <QrCode className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#352F2A]">
            GaonLab Kaushal Credential Verifier
          </h1>
          <p className="text-xs text-[#636160]">
            Public Ed25519 signature and status verification for GaonLab Kaushal Pilot credentials.
          </p>
        </div>

        {/* Manual Code Lookup */}
        <form onSubmit={handleLookup} className="skillup-card p-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#9E9B97] ml-2 shrink-0" />
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Enter credential code (e.g. KSH-ELECTR-2026-...)"
            className="flex-1 px-2 py-2 text-xs bg-transparent text-[#352F2A] font-mono focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold transition"
          >
            Verify
          </button>
        </form>

        {isLoading ? (
          <div className="skillup-card p-8 text-center text-xs font-semibold text-[#636160]">
            Verifying cryptographic Ed25519 signature...
          </div>
        ) : errorMessage ? (
          <div className="skillup-card p-6 border-[#FFD0D0] bg-[#FFE2E2] text-xs font-bold text-[#E5484D] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : result ? (
          <div className="skillup-card p-6 sm:p-8 space-y-5">
            {result.found && result.isValid ? (
              <div className="p-4 rounded-2xl bg-[#F2FAF5] border border-[#A1DCB9] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-8 h-8 text-[#389461] shrink-0" />
                  <div>
                    <div className="text-base font-extrabold text-[#389461]">
                      Credential Authentic &amp; Active
                    </div>
                    <div className="text-xs text-[#352F2A]">
                      Ed25519 signature verified • Payload SHA-256 integrity intact
                    </div>
                  </div>
                </div>
                <ProvenanceBadge state={result.provenanceState} />
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] flex items-start gap-3">
                <XCircle className="w-7 h-7 text-[#E5484D] shrink-0" />
                <div>
                  <div className="text-base font-extrabold text-[#E5484D]">
                    {result.found ? 'Credential Invalid / Inactive' : 'Credential Not Found'}
                  </div>
                  <div className="text-xs text-[#352F2A] mt-0.5">
                    {result.failureReason || 'Could not verify this credential.'}
                  </div>
                </div>
              </div>
            )}

            {result.found && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Credential Holder</div>
                  <div className="text-sm font-extrabold text-[#352F2A] mt-0.5">
                    {result.holderDisplayName}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Credential Code</div>
                  <div className="text-sm font-extrabold font-mono text-[#352F2A] mt-0.5">
                    {result.credentialCode}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] sm:col-span-2">
                  <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Verified Competency</div>
                  <div className="text-sm font-extrabold text-[#352F2A] mt-0.5">
                    {result.skillTitle} ({result.tradeName})
                  </div>
                  <div className="text-[11px] text-[#636160] mt-1 font-mono">
                    Status: {result.status} • Signature Verified: {result.signatureVerified ? 'YES' : 'NO'}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Issued On</div>
                  <div className="font-bold text-[#352F2A] mt-0.5">{formatShortDate(result.issuedAt)}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6]">
                  <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Verified At</div>
                  <div className="font-bold text-[#352F2A] mt-0.5">{formatShortDate(result.verifiedAt)}</div>
                </div>
              </div>
            )}

            {/* Pilot Issuer Notice */}
            <div className="p-3.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] text-xs text-[#636160] flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#FA9C4D] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#352F2A]">
                  Issuer: {result.issuer || 'GaonLab Kaushal Pilot'} (Non-Accredited Pilot)
                </div>
                <div className="text-[11px] mt-0.5">
                  {result.issuerNotice ||
                    'Non-accredited pilot credential issued by GaonLab Kaushal Pilot; not a government NCVET/NSDC statutory certificate.'}
                </div>
              </div>
            </div>

            {/* Shareable QR Verification Link */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFECE6] text-xs">
              <code className="text-[11px] font-mono text-[#636160] truncate max-w-md">{verifyUrl}</code>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-xs font-bold text-[#352F2A]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#389461]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy QR Link'}</span>
              </button>
            </div>
          </div>
        ) : null}

        <div className="text-center text-xs text-[#636160]">
          <Link to="/kaushal/passport" className="font-bold text-[#FA9C4D] hover:underline">
            Open Worker Skill Passport
          </Link>
          {' • '}
          <Link to="/kaushal/employer" className="font-bold text-[#FA9C4D] hover:underline">
            Open Employer Portal
          </Link>
        </div>
      </div>
    </div>
  );
};
