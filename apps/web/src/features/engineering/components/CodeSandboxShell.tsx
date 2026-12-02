import React, { useState } from 'react';
import {
  Code2,
  Copy,
  Play,
  RotateCcw,
  Check,
  Download,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { CodingExercise, CodingLanguage } from '../types/engineering';
import { loadEngineeringProgress, saveCodingDraft } from '../services/engineeringStorage';
import {
  evaluatePracticeProgram,
  type CompilerRunResult,
} from '../engine/practiceCompilerEngine';

interface CodeSandboxShellProps {
  studentId: string;
  exercise: CodingExercise;
}

const LANGUAGE_LABELS: Record<CodingLanguage, { label: string; badge: string }> = {
  c: { label: 'C (C11)', badge: 'Active' },
  cpp: { label: 'C++', badge: 'Planned' },
  python: { label: 'Python', badge: 'Planned' },
  java: { label: 'Java', badge: 'Planned' },
  javascript: { label: 'JavaScript', badge: 'Planned' },
};

export const CodeSandboxShell: React.FC<CodeSandboxShellProps> = ({
  studentId,
  exercise,
}) => {
  const initialDraft =
    loadEngineeringProgress(studentId).codingDrafts[exercise.id]?.code || exercise.starterCode;

  const [language, setLanguage] = useState<CodingLanguage>(exercise.language);
  const [code, setCode] = useState<string>(initialDraft);
  const [stdinText, setStdinText] = useState<string>(exercise.sampleInput);
  const [activeTab, setActiveTab] = useState<'output' | 'testcases' | 'hints'>('output');
  const [runResult, setRunResult] = useState<CompilerRunResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Ready. Click Run & Test Code to execute in the C simulator and check your solution.'
  );
  const [copied, setCopied] = useState(false);

  const handleSave = (nextCode: string) => {
    setCode(nextCode);
    saveCodingDraft(studentId, exercise.id, nextCode, language);
  };

  const handleRunAndTest = () => {
    const res = evaluatePracticeProgram(code, stdinText, exercise.testCases);
    setRunResult(res);
    setActiveTab('output');
    setStatusMessage(
      res.errors.length > 0
        ? `Error: ${res.errors.join(' ')}`
        : `${res.modeLabel}: ${res.passedChecks}/${res.totalChecks} checks working (${res.workingPercent}%).`
    );
  };

  const handleReset = () => {
    handleSave(exercise.starterCode);
    setRunResult(null);
    setStatusMessage('Starter template restored.');
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/x-c' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exercise.id}.c`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFECE6] pb-3.5">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FFEEDD] text-[#D47220] flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold text-[#352F2A]">{exercise.title}</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#CEECDA] text-[#246A42]">
                Client-Side C Simulator Ready
              </span>
            </div>
            <p className="text-xs text-[#636160] mt-0.5">{exercise.problemStatement}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['c', 'cpp', 'python', 'java', 'javascript'] as CodingLanguage[]).map((lang) => {
            const meta = LANGUAGE_LABELS[lang];
            const isC = lang === 'c';
            return (
              <button
                key={lang}
                type="button"
                onClick={() => isC && setLanguage(lang)}
                disabled={!isC}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  language === lang
                    ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                    : 'bg-[#FBFAF9] text-[#9E9B97] border-[#EFECE6] opacity-75 cursor-not-allowed'
                }`}
              >
                {meta.label} {!isC ? `(${meta.badge})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Editor Pane */}
        <div className="lg:col-span-2 space-y-2.5">
          <textarea
            value={code}
            onChange={(e) => handleSave(e.target.value)}
            rows={10}
            spellCheck={false}
            aria-label="C source code editor"
            className="w-full rounded-xl border border-[#EFECE6] bg-[#24201D] text-[#FAF5EF] font-mono text-xs p-3.5 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FA9C4D]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunAndTest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run &amp; Test Code</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Starter</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#246A42]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .c</span>
            </button>
          </div>
        </div>

        {/* Input / Output / Test Case Drawer */}
        <div className="space-y-3 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3.5 flex flex-col justify-between">
          {runResult && (
            <div className="rounded-lg bg-[#FFFFFF] border border-[#EFECE6] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-extrabold">
                <span>Working Status ({runResult.passedChecks}/{runResult.totalChecks})</span>
                <span
                  className={
                    runResult.workingPercent === 100 ? 'text-[#246A42]' : 'text-[#D47220]'
                  }
                >
                  {runResult.workingPercent}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    runResult.workingPercent === 100 ? 'bg-[#48AF76]' : 'bg-[#FA9C4D]'
                  }`}
                  style={{ width: `${runResult.workingPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-[#352F2A]">Standard Input (stdin)</div>
            <textarea
              value={stdinText}
              onChange={(e) => setStdinText(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-[#EFECE6] bg-[#FFFFFF] font-mono text-xs p-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex gap-1.5 border-b border-[#EFECE6] pb-1.5">
              {(['output', 'testcases', 'hints'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize ${
                    activeTab === tab
                      ? 'bg-[#FFEEDD] text-[#D47220]'
                      : 'text-[#636160] hover:bg-[#F8F4EE]'
                  }`}
                >
                  {tab === 'testcases' ? 'Test Cases' : tab}
                </button>
              ))}
            </div>

            {activeTab === 'output' && (
              <div className="rounded-lg bg-[#FFFFFF] border border-[#EFECE6] p-2.5 text-[11px] space-y-1.5">
                <div className="font-bold text-[#352F2A]">Execution Output</div>
                {runResult ? (
                  <pre className="rounded-lg bg-[#1D1917] text-[#FAF5EF] p-2.5 font-mono text-[11px] whitespace-pre-wrap">
                    {runResult.errors.length > 0
                      ? runResult.errors.join('\n')
                      : runResult.stdout || '(no stdout output)'}
                  </pre>
                ) : (
                  <p className="text-[#636160] leading-relaxed">{statusMessage}</p>
                )}
                <div className="pt-1 border-t border-[#EFECE6] font-mono text-[10px] text-[#9E9B97]">
                  Expected sample output: {exercise.sampleOutput}
                </div>
              </div>
            )}

            {activeTab === 'testcases' && (
              <div className="space-y-2">
                {exercise.testCases.map((tc) => {
                  const outcome = runResult?.testOutcomes.find((o) => o.id === tc.id);
                  return (
                    <div
                      key={tc.id}
                      className={`rounded-lg border p-2 text-[11px] space-y-1 ${
                        outcome
                          ? outcome.passed
                            ? 'bg-[#CEECDA]/40 border-[#A7DFC0]'
                            : 'bg-[#FFEEDD]/60 border-[#FFD9B8]'
                          : 'bg-[#FFFFFF] border-[#EFECE6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-[#352F2A]">
                        <span>{tc.label}</span>
                        {outcome &&
                          (outcome.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#246A42]" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-[#D47220]" />
                          ))}
                      </div>
                      <div className="font-mono text-[10px] text-[#636160]">
                        Expected: {tc.expectedOutput}
                      </div>
                      {outcome && (
                        <div className="font-mono text-[10px] text-[#352F2A]">
                          Actual: {outcome.actualOutput}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'hints' && (
              <ul className="space-y-1.5 text-[11px] text-[#636160] list-disc pl-4">
                {exercise.hints.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
