import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileVideo,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  createClaimVideoUploadUrl,
  requestVideoChallenge,
  submitClaimVideoProof,
  uploadBinaryToSignedUrl,
} from '../services/kaushalApi';
import {
  computeBlobSha256Hex,
  extractVideoPerceptualHashes,
} from '../services/videoFingerprint';
import {
  CaptureChallengeDTO,
  SkillClaimDTO,
  VideoCaptureSource,
  VideoVerificationReportDTO,
} from '../types';
import { VideoVerificationBadge } from './kaushalUi';

export interface VideoProofRecorderModalProps {
  isOpen: boolean;
  claim: SkillClaimDTO;
  accountId: string;
  onClose: () => void;
  onSuccess: (
    report: VideoVerificationReportDTO,
    localPreview?: { assetId: string; blob: Blob }
  ) => void;
}

type ChallengeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; challenge: CaptureChallengeDTO }
  | { kind: 'error'; message: string };

type LiveCaptureState =
  | { kind: 'idle' }
  | { kind: 'starting_camera' }
  | { kind: 'previewing' }
  | { kind: 'recording'; startedAtMs: number; elapsedSec: number }
  | {
      kind: 'recorded';
      blob: Blob;
      previewUrl: string;
      mimeType: string;
      recordedDurationSec: number;
    }
  | { kind: 'error'; message: string };

type FileUploadState =
  | { kind: 'empty' }
  | { kind: 'selected'; file: File; previewUrl: string; mimeType: string };

type SubmissionState =
  | { kind: 'idle' }
  | { kind: 'submitting'; stageLabel: string }
  | { kind: 'done'; report: VideoVerificationReportDTO; hashCount: number; sha256Prefix: string }
  | { kind: 'error'; message: string };

const RECORDER_MIME_CANDIDATES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
] as const;

function pickSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  for (const candidate of RECORDER_MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return '';
}

function formatDurationTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const VideoProofRecorderModal: React.FC<VideoProofRecorderModalProps> = ({
  isOpen,
  claim,
  accountId,
  onClose,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<VideoCaptureSource>('LIVE_CAMERA');
  const [challengeState, setChallengeState] = useState<ChallengeState>({ kind: 'idle' });
  const [liveState, setLiveState] = useState<LiveCaptureState>({ kind: 'idle' });
  const [fileState, setFileState] = useState<FileUploadState>({ kind: 'empty' });
  const [submissionState, setSubmissionState] = useState<SubmissionState>({ kind: 'idle' });

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const livePreviewUrlRef = useRef<string | null>(null);
  const filePreviewUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraTracks = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore already-stopped recorder
      }
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
  }, []);

  const revokeLivePreview = useCallback(() => {
    if (livePreviewUrlRef.current) {
      URL.revokeObjectURL(livePreviewUrlRef.current);
      livePreviewUrlRef.current = null;
    }
  }, []);

  const revokeFilePreview = useCallback(() => {
    if (filePreviewUrlRef.current) {
      URL.revokeObjectURL(filePreviewUrlRef.current);
      filePreviewUrlRef.current = null;
    }
  }, []);

  const fetchChallenge = useCallback(async () => {
    setChallengeState({ kind: 'loading' });
    try {
      const challenge = await requestVideoChallenge({
        accountId,
        workerProfileId: claim.workerProfileId,
      });
      setChallengeState({ kind: 'ready', challenge });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to issue live capture challenge code';
      setChallengeState({ kind: 'error', message });
    }
  }, [accountId, claim.workerProfileId]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraTracks();
      revokeLivePreview();
      revokeFilePreview();
      return;
    }

    setActiveTab('LIVE_CAMERA');
    setLiveState({ kind: 'idle' });
    setFileState({ kind: 'empty' });
    setSubmissionState({ kind: 'idle' });
    void fetchChallenge();

    return () => {
      stopCameraTracks();
      revokeLivePreview();
      revokeFilePreview();
    };
  }, [isOpen, claim.id, fetchChallenge, stopCameraTracks, revokeLivePreview, revokeFilePreview]);

  useEffect(() => {
    if (
      (liveState.kind === 'previewing' || liveState.kind === 'recording') &&
      liveVideoRef.current &&
      mediaStreamRef.current
    ) {
      liveVideoRef.current.srcObject = mediaStreamRef.current;
    }
  }, [liveState.kind]);

  useEffect(() => {
    if (liveState.kind !== 'recording') return;
    const interval = window.setInterval(() => {
      setLiveState((prev) =>
        prev.kind === 'recording'
          ? {
              ...prev,
              elapsedSec: (Date.now() - prev.startedAtMs) / 1000,
            }
          : prev
      );
    }, 250);
    return () => window.clearInterval(interval);
  }, [liveState.kind]);

  const handleCloseModal = () => {
    stopCameraTracks();
    revokeLivePreview();
    revokeFilePreview();
    onClose();
  };

  const handleSwitchTab = (nextTab: VideoCaptureSource) => {
    if (nextTab === activeTab) return;
    if (nextTab !== 'LIVE_CAMERA') {
      stopCameraTracks();
      if (liveState.kind === 'previewing' || liveState.kind === 'recording') {
        setLiveState({ kind: 'idle' });
      }
    }
    setSubmissionState({ kind: 'idle' });
    setActiveTab(nextTab);
  };

  const startCameraPreview = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setLiveState({
        kind: 'error',
        message:
          'Camera access is unavailable in this browser context. Use HTTPS/localhost or switch to the Upload Video File tab.',
      });
      return;
    }

    stopCameraTracks();
    revokeLivePreview();
    setSubmissionState({ kind: 'idle' });
    setLiveState({ kind: 'starting_camera' });

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (primaryErr) {
        if (
          primaryErr instanceof DOMException &&
          (primaryErr.name === 'NotFoundError' || primaryErr.name === 'OverconstrainedError')
        ) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw primaryErr;
        }
      }

      mediaStreamRef.current = stream;
      setLiveState({ kind: 'previewing' });
    } catch (err) {
      const message =
        err instanceof Error
          ? `Could not open camera/microphone: ${err.message}`
          : 'Could not open camera/microphone';
      setLiveState({ kind: 'error', message });
    }
  };

  const startRecording = () => {
    const stream = mediaStreamRef.current;
    if (!stream || typeof MediaRecorder === 'undefined') {
      setLiveState({
        kind: 'error',
        message: 'MediaRecorder is not supported in this browser. Try uploading a video file.',
      });
      return;
    }

    const mimeType = pickSupportedRecorderMimeType();
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    recordedChunksRef.current = [];
    const startedAtMs = Date.now();

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const resolvedMime =
        recorder.mimeType || mimeType || recordedChunksRef.current[0]?.type || 'video/webm';
      const blob = new Blob(recordedChunksRef.current, { type: resolvedMime });
      const recordedDurationSec = Math.max(0.5, (Date.now() - startedAtMs) / 1000);

      for (const track of stream.getTracks()) {
        track.stop();
      }
      if (mediaStreamRef.current === stream) {
        mediaStreamRef.current = null;
      }
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = null;
      }

      if (blob.size === 0) {
        setLiveState({
          kind: 'error',
          message: 'Recorded video was empty. Please record at least 3 seconds of video.',
        });
        return;
      }

      revokeLivePreview();
      const previewUrl = URL.createObjectURL(blob);
      livePreviewUrlRef.current = previewUrl;
      setLiveState({
        kind: 'recorded',
        blob,
        previewUrl,
        mimeType: resolvedMime,
        recordedDurationSec,
      });
    };

    recorder.onerror = () => {
      stopCameraTracks();
      setLiveState({
        kind: 'error',
        message: 'Video recording interrupted. Please try again.',
      });
    };

    mediaRecorderRef.current = recorder;
    recorder.start(250);
    setLiveState({ kind: 'recording', startedAtMs, elapsedSec: 0 });
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  };

  const handleSelectUploadFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    revokeFilePreview();
    const previewUrl = URL.createObjectURL(file);
    filePreviewUrlRef.current = previewUrl;
    setSubmissionState({ kind: 'idle' });
    setFileState({
      kind: 'selected',
      file,
      previewUrl,
      mimeType: file.type || 'video/mp4',
    });
  };

  const handleSubmitProof = async () => {
    const activePayload =
      activeTab === 'LIVE_CAMERA' && liveState.kind === 'recorded'
        ? {
            blob: liveState.blob,
            mimeType: liveState.mimeType,
            captureSource: 'LIVE_CAMERA' as const,
            fallbackDurationSec: liveState.recordedDurationSec,
          }
        : activeTab === 'FILE_UPLOAD' && fileState.kind === 'selected'
          ? {
              blob: fileState.file,
              mimeType: fileState.mimeType,
              captureSource: 'FILE_UPLOAD' as const,
              fallbackDurationSec: undefined,
            }
          : null;

    if (!activePayload) return;

    if (activePayload.captureSource === 'LIVE_CAMERA' && challengeState.kind !== 'ready') {
      setSubmissionState({
        kind: 'error',
        message: 'Live capture challenge code is missing. Refresh the challenge code and re-record.',
      });
      return;
    }

    try {
      setSubmissionState({
        kind: 'submitting',
        stageLabel: 'Computing SHA-256 & 5-frame dHash fingerprint...',
      });

      const [sha256Hash, fingerprint] = await Promise.all([
        computeBlobSha256Hex(activePayload.blob),
        extractVideoPerceptualHashes(activePayload.blob, {
          fallbackDurationSec: activePayload.fallbackDurationSec,
        }),
      ]);

      const resolvedDurationSec =
        fingerprint.durationSec > 0
          ? fingerprint.durationSec
          : activePayload.fallbackDurationSec;

      const challengeCode =
        challengeState.kind === 'ready'
          ? challengeState.challenge.challengeCode
          : 'FILE_UPLOAD';
      const challengeToken =
        challengeState.kind === 'ready' ? challengeState.challenge.challengeToken : '';

      setSubmissionState({
        kind: 'submitting',
        stageLabel: 'Requesting signed storage upload URL...',
      });

      const uploadInfo = await createClaimVideoUploadUrl(claim.id, {
        accountId,
        workerProfileId: claim.workerProfileId,
        mimeType: activePayload.mimeType,
        fileSizeBytes: Math.max(1, activePayload.blob.size),
        sha256Hash,
        durationSec: resolvedDurationSec,
        captureSource: activePayload.captureSource,
        challengeCode,
      });

      setSubmissionState({
        kind: 'submitting',
        stageLabel: 'Uploading video proof...',
      });

      await uploadBinaryToSignedUrl(uploadInfo.uploadUrl, activePayload.blob, activePayload.mimeType);

      setSubmissionState({
        kind: 'submitting',
        stageLabel: 'Running 5-layer video genuineness verification...',
      });

      const result = await submitClaimVideoProof(claim.id, {
        accountId,
        workerProfileId: claim.workerProfileId,
        storageKey: uploadInfo.storageKey,
        mimeType: activePayload.mimeType,
        fileSizeBytes: Math.max(1, activePayload.blob.size),
        sha256Hash,
        perceptualHashes: fingerprint.perceptualHashes,
        durationSec: resolvedDurationSec,
        captureSource: activePayload.captureSource,
        challengeCode,
        challengeToken,
        capturedAt: new Date().toISOString(),
      });

      setSubmissionState({
        kind: 'done',
        report: result.verificationReport,
        hashCount: fingerprint.perceptualHashes.length,
        sha256Prefix: sha256Hash.slice(0, 14),
      });
      onSuccess(result.verificationReport, {
        assetId: result.asset.id,
        blob: activePayload.blob,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to verify and attach video proof';
      setSubmissionState({ kind: 'error', message });
    }
  };

  if (!isOpen) return null;

  const canSubmit =
    submissionState.kind !== 'submitting' &&
    submissionState.kind !== 'done' &&
    ((activeTab === 'LIVE_CAMERA' &&
      liveState.kind === 'recorded' &&
      challengeState.kind === 'ready') ||
      (activeTab === 'FILE_UPLOAD' && fileState.kind === 'selected'));

  return (
    <div className="fixed inset-0 z-50 bg-[#231F1C]/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-2xl w-full bg-[#FFFFFF] rounded-3xl border border-[#EFECE6] p-6 sm:p-7 shadow-soft-lg space-y-5 my-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D47220]">
              <Video className="w-3.5 h-3.5" />
              Video Proof-of-Work Verification
            </span>
            <h2 className="text-lg font-extrabold text-[#352F2A] mt-0.5">{claim.skillTitle}</h2>
            <p className="text-xs text-[#636160]">
              {claim.tradeName} • Attach live camera proof or upload a clip for SHA-256 and 5-frame perceptual dHash verification.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Close video proof modal"
            className="p-1.5 rounded-xl hover:bg-[#FAF5EF] text-[#636160]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Result Screen after successful verification */}
        {submissionState.kind === 'done' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#352F2A] flex items-center gap-1.5">
                  {submissionState.report.verdict === 'HIGH_CONFIDENCE_ORIGINAL' ? (
                    <ShieldCheck className="w-4 h-4 text-[#389461]" />
                  ) : submissionState.report.verdict === 'FLAGGED_DUPLICATE_OR_SYNTHETIC' ? (
                    <ShieldAlert className="w-4 h-4 text-[#E5484D]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  <span>Verification Report Recorded</span>
                </span>
                <span className="text-[11px] font-mono text-[#636160]">
                  {submissionState.hashCount} dHash frames • SHA {submissionState.sha256Prefix}...
                </span>
              </div>

              <VideoVerificationBadge report={submissionState.report} showDetails={false} />

              <div className="space-y-2 pt-2 border-t border-[#EFECE6]">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#636160]">
                  Pipeline Signals ({submissionState.report.signals.length})
                </div>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {submissionState.report.signals.map((sig) => (
                    <div
                      key={sig.code}
                      className={`p-2.5 rounded-xl border text-xs ${
                        sig.severity === 'FLAG'
                          ? 'bg-[#FFE2E2]/70 border-[#FFD0D0] text-[#E5484D]'
                          : sig.severity === 'WARN'
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-white border-[#EFECE6] text-[#352F2A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="font-mono text-[11px]">{sig.code}</span>
                        <span className="text-[10px] uppercase">{sig.severity}</span>
                      </div>
                      <p className="text-[11px] mt-0.5 opacity-90">{sig.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-5 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold shadow-orange-glow transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Live Challenge Banner */}
            <div className="p-3.5 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#D47220]">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Session Challenge Code</span>
                </div>
                {challengeState.kind === 'ready' ? (
                  <div className="text-xs text-[#352F2A]">
                    Hold up or speak this code while performing your skill:{' '}
                    <span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#352F2A] text-[#FBFAF9] font-mono font-extrabold tracking-widest">
                      {challengeState.challenge.challengeCode}
                    </span>
                  </div>
                ) : challengeState.kind === 'loading' ? (
                  <div className="text-xs text-[#636160]">Generating fresh challenge code...</div>
                ) : (
                  <div className="text-xs text-[#E5484D]">
                    {challengeState.kind === 'error'
                      ? challengeState.message
                      : 'Challenge code unavailable'}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => void fetchChallenge()}
                disabled={challengeState.kind === 'loading'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#FFD9B8] hover:bg-[#FFEEDD] text-[11px] font-bold text-[#D47220] shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${challengeState.kind === 'loading' ? 'animate-spin' : ''}`}
                />
                <span>New Code</span>
              </button>
            </div>

            {/* Capture Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
              <button
                type="button"
                onClick={() => handleSwitchTab('LIVE_CAMERA')}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold transition ${
                  activeTab === 'LIVE_CAMERA'
                    ? 'bg-white text-[#352F2A] shadow-soft-sm'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
              >
                <Camera className="w-4 h-4 text-[#FA9C4D]" />
                <span>Record Live Video (High Assurance)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('FILE_UPLOAD')}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold transition ${
                  activeTab === 'FILE_UPLOAD'
                    ? 'bg-white text-[#352F2A] shadow-soft-sm'
                    : 'text-[#636160] hover:text-[#352F2A]'
                }`}
              >
                <Upload className="w-4 h-4 text-[#636160]" />
                <span>Upload Video File (Lower Assurance)</span>
              </button>
            </div>

            {/* TAB 1: LIVE CAMERA RECORDER */}
            {activeTab === 'LIVE_CAMERA' && (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-[#231F1C] border border-[#EFECE6] aspect-video flex items-center justify-center">
                  {(liveState.kind === 'previewing' || liveState.kind === 'recording') && (
                    <video
                      ref={liveVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )}

                  {liveState.kind === 'recorded' && (
                    <video
                      controls
                      src={liveState.previewUrl}
                      className="w-full h-full object-contain bg-black"
                    />
                  )}

                  {(liveState.kind === 'idle' ||
                    liveState.kind === 'starting_camera' ||
                    liveState.kind === 'error') && (
                    <div className="p-6 text-center space-y-3 max-w-md">
                      <Camera className="w-10 h-10 text-[#FA9C4D] mx-auto" />
                      <div className="text-sm font-bold text-[#FBFAF9]">
                        {liveState.kind === 'starting_camera'
                          ? 'Starting camera and microphone...'
                          : 'Record yourself demonstrating this skill'}
                      </div>
                      <p className="text-xs text-[#D9D6D0]">
                        Live camera videos with a spoken or visible challenge code qualify for High Confidence Original status.
                      </p>
                      {liveState.kind === 'error' && (
                        <div className="p-2.5 rounded-xl bg-[#FFE2E2] text-[#E5484D] text-xs font-semibold">
                          {liveState.message}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => void startCameraPreview()}
                        disabled={liveState.kind === 'starting_camera'}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-extrabold transition"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {liveState.kind === 'starting_camera' ? 'Opening Camera...' : 'Open Camera'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Challenge Code Overlay during Preview / Recording */}
                  {(liveState.kind === 'previewing' || liveState.kind === 'recording') &&
                    challengeState.kind === 'ready' && (
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                        <div className="px-3 py-1.5 rounded-xl bg-[#231F1C]/80 backdrop-blur-sm border border-[#FA9C4D]/60 text-[#FBFAF9] text-xs font-bold">
                          Hold up or speak this code while performing your skill:{' '}
                          <span className="font-mono font-extrabold text-[#FA9C4D] tracking-widest ml-1">
                            {challengeState.challenge.challengeCode}
                          </span>
                        </div>
                        {liveState.kind === 'recording' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E5484D] text-white text-xs font-mono font-extrabold shrink-0">
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                            REC {formatDurationTimer(liveState.elapsedSec)}
                          </span>
                        )}
                      </div>
                    )}
                </div>

                {/* Live Camera Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-[#636160]">
                    {liveState.kind === 'recorded'
                      ? `Recorded clip: ${formatBytes(liveState.blob.size)} • ~${liveState.recordedDurationSec.toFixed(1)}s`
                      : 'Aim for at least 5–15 seconds showing tools, hands, and work result.'}
                  </div>
                  <div className="flex items-center gap-2">
                    {liveState.kind === 'previewing' && (
                      <button
                        type="button"
                        onClick={startRecording}
                        disabled={challengeState.kind !== 'ready'}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5484D] hover:bg-[#C93B40] disabled:opacity-50 text-white text-xs font-extrabold transition"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Start Recording</span>
                      </button>
                    )}
                    {liveState.kind === 'recording' && (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#352F2A] hover:bg-[#231F1C] text-white text-xs font-extrabold transition"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop Recording</span>
                      </button>
                    )}
                    {liveState.kind === 'recorded' && (
                      <button
                        type="button"
                        onClick={() => void startCameraPreview()}
                        disabled={submissionState.kind === 'submitting'}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-xs font-bold text-[#352F2A]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-record</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FILE UPLOAD (LOWER ASSURANCE) */}
            {activeTab === 'FILE_UPLOAD' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Uploaded files are marked <strong className="font-mono">FILE_UPLOAD</strong> and automatically routed for human Trade Assessor review because they lack live challenge-code capture.
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleSelectUploadFile}
                  className="hidden"
                />

                {fileState.kind === 'empty' ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full p-8 rounded-2xl border-2 border-dashed border-[#D9D6D0] hover:border-[#FA9C4D] bg-[#FBFAF9] hover:bg-[#FFF9F4] text-center space-y-2 transition"
                  >
                    <FileVideo className="w-9 h-9 text-[#FA9C4D] mx-auto" />
                    <div className="text-xs font-extrabold text-[#352F2A]">
                      Choose a video file from device storage
                    </div>
                    <div className="text-[11px] text-[#636160]">
                      MP4, WebM, or MOV • SHA-256 and 5-frame dHash duplicate checks run before upload
                    </div>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <video
                      controls
                      src={fileState.previewUrl}
                      className="w-full rounded-2xl bg-black max-h-64"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#352F2A] font-semibold truncate">
                        {fileState.file.name} ({formatBytes(fileState.file.size)})
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={submissionState.kind === 'submitting'}
                        className="px-3 py-1.5 rounded-xl bg-[#FAF5EF] border border-[#EFECE6] hover:bg-[#FFEEDD] text-[11px] font-bold text-[#352F2A]"
                      >
                        Choose Another File
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Submission Progress / Error */}
            {submissionState.kind === 'submitting' && (
              <div className="p-3 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] text-xs font-bold text-[#D47220] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                <span>{submissionState.stageLabel}</span>
              </div>
            )}
            {submissionState.kind === 'error' && (
              <div className="p-3 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-bold text-[#E5484D] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submissionState.message}</span>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EFECE6]">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={submissionState.kind === 'submitting'}
                className="px-4 py-2.5 rounded-2xl border border-[#EFECE6] text-xs font-bold text-[#636160] hover:bg-[#FAF5EF]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitProof()}
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-extrabold shadow-orange-glow transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submissionState.kind === 'submitting'
                    ? 'Verifying...'
                    : 'Verify & Attach Proof'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
