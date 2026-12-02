import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { CodingTestCase } from '../types/engineering';
import {
  evaluatePracticeProgram,
  type CompilerRunResult,
} from '../engine/practiceCompilerEngine';
import {
  loadEngineeringProgress,
  saveCodingDraft,
} from '../services/engineeringStorage';

export interface PracticePreset {
  id: string;
  label: string;
  starterCode: string;
  sampleStdin: string;
  testCases: CodingTestCase[];
}

export const DEFAULT_C_PRACTICE_PRESETS: PracticePreset[] = [
  {
    id: 'free-sandbox',
    label: 'Custom C Scratchpad',
    starterCode: `#include <stdio.h>

int main(void) {
    /* Enter any C program and click Run & Test! */
    int x = 10, y = 20;
    printf("Result = %d\\n", x + y);
    return 0;
}`,
    sampleStdin: '',
    testCases: [],
  },
  {
    id: 'c-basics',
    label: 'Hello & Division',
    starterCode: `#include <stdio.h>

int main(void) {
    int a = 7;
    int b = 2;
    double exact = (double)a / b;
    printf("Int div: %d\\n", a / b);
    printf("Exact div: %.2f\\n", exact);
    return 0;
}`,
    sampleStdin: '',
    testCases: [
      {
        id: 'tc-basic-1',
        label: 'Division precision check',
        stdin: '',
        expectedOutput: 'Int div: 3\nExact div: 3.50',
        explanation: 'Integer division truncates; double cast preserves decimals.',
      },
    ],
  },
  {
    id: 'c-loops',
    label: 'Loops & Sum',
    starterCode: `#include <stdio.h>

int main(void) {
    int n = 5;
    int sum = 0;
    for (int i = 1; i <= n; i++) {
        sum += i;
    }
    printf("Sum 1..%d = %d\\n", n, sum);
    return 0;
}`,
    sampleStdin: '',
    testCases: [
      {
        id: 'tc-loop-1',
        label: 'Cumulative sum 1..5',
        stdin: '',
        expectedOutput: 'Sum 1..5 = 15',
        explanation: '1 + 2 + 3 + 4 + 5 = 15.',
      },
    ],
  },
  {
    id: 'c-bitwise',
    label: 'Bitwise Ops',
    starterCode: `#include <stdio.h>

int main(void) {
    unsigned reg = 0x05;
    reg |= (1 << 3);   // Set bit 3
    reg &= ~(1 << 0);  // Clear bit 0
    printf("Register hex: 0x%X, dec: %d\\n", reg, reg);
    return 0;
}`,
    sampleStdin: '',
    testCases: [
      {
        id: 'tc-bit-1',
        label: 'Set bit 3, clear bit 0 on 0x05',
        stdin: '',
        expectedOutput: 'Register hex: 0xC, dec: 12',
        explanation: '0b0101 -> 0b1101 -> 0b1100 = 12 (0xC).',
      },
    ],
  },
  {
    id: 'c-io',
    label: 'scanf Input',
    starterCode: `#include <stdio.h>

int main(void) {
    int x = 0, y = 0;
    scanf("%d %d", &x, &y);
    printf("Sum = %d\\n", x + y);
    return 0;
}`,
    sampleStdin: '14 28',
    testCases: [
      {
        id: 'tc-io-1',
        label: 'Case 1: 14 + 28',
        stdin: '14 28',
        expectedOutput: 'Sum = 42',
        explanation: 'Reads two ints via scanf and prints their sum.',
      },
      {
        id: 'tc-io-2',
        label: 'Case 2: 5 + 9',
        stdin: '5 9',
        expectedOutput: 'Sum = 14',
        explanation: 'Verifies general logic.',
      },
    ],
  },
];

interface PracticeCompilerPanelProps {
  studentId: string;
  practiceKey: string;
  title?: string;
  initialCode?: string;
  initialStdin?: string;
  testCases?: CodingTestCase[];
  compact?: boolean;
}

export const PracticeCompilerPanel: React.FC<PracticeCompilerPanelProps> = ({
  studentId,
  practiceKey,
  title = 'Dynamic C Compiler & Practice',
  initialCode,
  initialStdin,
  testCases,
  compact = false,
}) => {
  const savedDraft = loadEngineeringProgress(studentId).codingDrafts[practiceKey]?.code;
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialCode ? 'custom' : DEFAULT_C_PRACTICE_PRESETS[0].id
  );
  const activePreset =
    DEFAULT_C_PRACTICE_PRESETS.find((p) => p.id === selectedPresetId) ||
    DEFAULT_C_PRACTICE_PRESETS[0];

  const [code, setCode] = useState<string>(
    savedDraft || initialCode || activePreset.starterCode
  );
  const [stdinText, setStdinText] = useState<string>(
    initialStdin ?? (initialCode ? '' : activePreset.sampleStdin)
  );
  const [verifyAgainstPreset, setVerifyAgainstPreset] = useState<boolean>(false);
  const [activeTests, setActiveTests] = useState<CodingTestCase[]>(
    testCases ?? []
  );
  const [runResult, setRunResult] = useState<CompilerRunResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync when the user opens a different .c file in the reader
  useEffect(() => {
    if (initialCode) {
      setSelectedPresetId('custom');
      setCode(savedDraft || initialCode);
      setStdinText(initialStdin || '');
      setActiveTests(testCases || []);
      setVerifyAgainstPreset(Boolean(testCases && testCases.length > 0));
      setRunResult(null);
    }
  }, [practiceKey, initialCode]);

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    saveCodingDraft(studentId, practiceKey, nextCode, 'c');
  };

  const handlePresetSwitch = (presetId: string) => {
    const preset = DEFAULT_C_PRACTICE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    handleCodeChange(preset.starterCode);
    setStdinText(preset.sampleStdin);
    setActiveTests(preset.testCases);
    setVerifyAgainstPreset(false); // Always default to dynamic custom execution unless user opts into preset tests
    setRunResult(null);
  };

  const handleClearToBlank = () => {
    setSelectedPresetId('free-sandbox');
    const blankC = `#include <stdio.h>

int main(void) {
    
    return 0;
}`;
    handleCodeChange(blankC);
    setStdinText('');
    setActiveTests([]);
    setVerifyAgainstPreset(false);
    setRunResult(null);
  };

  const handleRun = () => {
    const testsToUse = verifyAgainstPreset ? activeTests : [];
    const res = evaluatePracticeProgram(code, stdinText, testsToUse);
    setRunResult(res);
  };

  const handleReset = () => {
    const target = initialCode || activePreset.starterCode;
    handleCodeChange(target);
    setStdinText(initialStdin ?? activePreset.sampleStdin);
    setRunResult(null);
  };

  const handleCopy = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(code).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([code], { type: 'text/x-c' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${practiceKey.replace(/[^a-zA-Z0-9_-]/g, '_')}.c`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#EFECE6] pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FFEEDD] text-[#D47220] flex items-center justify-center shrink-0">
            <Terminal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#352F2A] truncate">
              {title}
            </h3>
            <p className="text-[10px] text-[#636160]">
              Write &amp; test any C code • Instant syntax, error &amp; output feedback
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleClearToBlank}
            title="Blank C template"
            className="p-1.5 rounded-lg border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[#352F2A]"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="p-1.5 rounded-lg border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[#352F2A]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#246A42]" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            title="Download .c source"
            className="p-1.5 rounded-lg border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[#352F2A]"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset code"
            className="p-1.5 rounded-lg border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-[#352F2A]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Practice Presets + Free-Code Selection */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {initialCode && (
          <button
            type="button"
            onClick={handleReset}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
              selectedPresetId === 'custom'
                ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                : 'bg-[#FBFAF9] text-[#636160] border-[#EFECE6]'
            }`}
          >
            Current Material
          </button>
        )}
        {DEFAULT_C_PRACTICE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handlePresetSwitch(preset.id)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
              selectedPresetId === preset.id
                ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                : 'bg-[#FBFAF9] text-[#636160] border-[#EFECE6] hover:border-[#FFD9B8]'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Optional Challenge Verification Toggle (only shown if preset has sample checks) */}
      {activeTests.length > 0 && (
        <label className="flex items-center gap-2 text-[11px] font-semibold text-[#636160] cursor-pointer">
          <input
            type="checkbox"
            checked={verifyAgainstPreset}
            onChange={(e) => setVerifyAgainstPreset(e.target.checked)}
          />
          <span>Verify against preset expected output ({activeTests.length} checks)</span>
        </label>
      )}

      {/* Code Editor */}
      <textarea
        value={code}
        onChange={(e) => handleCodeChange(e.target.value)}
        rows={compact ? 11 : 10}
        spellCheck={false}
        aria-label="Dynamic C compiler code editor"
        className="w-full rounded-xl border border-[#EFECE6] bg-[#24201D] text-[#FAF5EF] font-mono text-xs p-3 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FA9C4D]"
      />

      {/* Stdin + Run Action */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <input
          type="text"
          value={stdinText}
          onChange={(e) => setStdinText(e.target.value)}
          placeholder="Optional stdin (for scanf, e.g. 14 28)"
          className="flex-1 px-3 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] font-mono text-xs text-[#352F2A]"
        />
        <button
          type="button"
          onClick={handleRun}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold shrink-0"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Compile &amp; Run</span>
        </button>
      </div>

      {/* Responsive Compile / Error / Output Feedback */}
      {runResult && (
        <div className="space-y-2.5 pt-1">
          {/* Status Banner + Progress Meter */}
          <div
            className={`rounded-xl border p-3 space-y-1.5 ${
              runResult.ok && runResult.workingPercent === 100
                ? 'bg-[#CEECDA]/45 border-[#A7DFC0]'
                : runResult.ok
                  ? 'bg-[#FFEEDD]/60 border-[#FFD9B8]'
                  : 'bg-[#FFE2E2] border-[#FFD0D0]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span
                className={
                  runResult.ok && runResult.workingPercent === 100
                    ? 'text-[#246A42]'
                    : runResult.ok
                      ? 'text-[#D47220]'
                      : 'text-[#C93B3B]'
                }
              >
                {runResult.ok
                  ? runResult.workingPercent === 100
                    ? `✓ Correct & Working (${runResult.passedChecks}/${runResult.totalChecks} checks, ${runResult.executionMs}ms)`
                    : `Partial Match (${runResult.passedChecks}/${runResult.totalChecks} checks passed)`
                  : '✗ Compilation / Runtime Error'}
              </span>
              <span className="font-mono">{runResult.workingPercent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#FFFFFF]/80 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  !runResult.ok
                    ? 'bg-[#E5484D]'
                    : runResult.workingPercent === 100
                      ? 'bg-[#48AF76]'
                      : 'bg-[#FA9C4D]'
                }`}
                style={{ width: `${runResult.workingPercent}%` }}
              />
            </div>
          </div>

          {/* Warnings if any */}
          {runResult.warnings.length > 0 && (
            <div className="rounded-xl border border-[#FFD9B8] bg-[#FAF5EF] p-2.5 text-[11px] font-mono text-[#D47220] space-y-0.5">
              {runResult.warnings.map((w, i) => (
                <div key={i}>Warning: {w}</div>
              ))}
            </div>
          )}

          {/* Program Output / Error Console */}
          <div className="rounded-xl border border-[#EFECE6] bg-[#1D1917] text-[#FAF5EF] p-3 font-mono text-xs space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[#9E9B97]">
              {runResult.errors.length > 0 ? 'Compiler Diagnostics' : `Standard Output (${runResult.modeLabel})`}
            </div>
            {runResult.errors.length > 0 ? (
              <div className="text-[#FF8585] whitespace-pre-wrap leading-relaxed">
                {runResult.errors.join('\n')}
              </div>
            ) : (
              <div className="whitespace-pre-wrap leading-relaxed">
                {runResult.stdout || '(Compiled & exited with code 0 — no stdout produced)'}
              </div>
            )}
          </div>

          {/* Per-check results */}
          <div className="space-y-1.5">
            {runResult.testOutcomes.map((tc) => (
              <div
                key={tc.id}
                className={`rounded-xl border p-2.5 text-[11px] flex items-start gap-2 ${
                  tc.passed
                    ? 'bg-[#CEECDA]/40 border-[#A7DFC0] text-[#246A42]'
                    : 'bg-[#FFEEDD]/60 border-[#FFD9B8] text-[#D47220]'
                }`}
              >
                {tc.passed ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-extrabold">{tc.label}</div>
                  <div className="font-mono text-[10px] break-words">
                    {tc.actualOutput}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
