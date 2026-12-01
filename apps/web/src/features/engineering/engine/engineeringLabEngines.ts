export type GateType = 'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export function evaluateLogicGate(gate: GateType, a: 0 | 1, b: 0 | 1): 0 | 1 {
  switch (gate) {
    case 'AND':
      return a === 1 && b === 1 ? 1 : 0;
    case 'OR':
      return a === 1 || b === 1 ? 1 : 0;
    case 'NAND':
      return a === 1 && b === 1 ? 0 : 1;
    case 'NOR':
      return a === 1 || b === 1 ? 0 : 1;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'XNOR':
      return a === b ? 1 : 0;
  }
}

export function generateTruthTable(
  gate: GateType
): Array<{ a: 0 | 1; b: 0 | 1; out: 0 | 1 }> {
  const inputs: Array<[0 | 1, 0 | 1]> = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];
  return inputs.map(([a, b]) => ({ a, b, out: evaluateLogicGate(gate, a, b) }));
}

export interface RadixConversionResult {
  clampedDecimal: number;
  binary8: string;
  octal: string;
  hex: string;
  highNibble: string;
  lowNibble: string;
  signed8Value: number;
  unsigned8Value: number;
  bitWeights: Array<{ bitIndex: number; bit: 0 | 1; weight: number }>;
}

export function convertNumberRepresentations(
  rawDecimal: number,
  signedMode: boolean
): RadixConversionResult {
  const minVal = signedMode ? -128 : 0;
  const maxVal = signedMode ? 127 : 255;
  const clamped = Math.max(minVal, Math.min(maxVal, Math.trunc(rawDecimal || 0)));
  const unsigned8 = clamped < 0 ? (256 + clamped) & 0xff : clamped & 0xff;
  const binary8 = unsigned8.toString(2).padStart(8, '0');
  const signed8Value = unsigned8 >= 128 ? unsigned8 - 256 : unsigned8;

  const bitWeights = binary8.split('').map((ch, idx) => {
    const bitIndex = 7 - idx;
    const rawWeight = Math.pow(2, bitIndex);
    return {
      bitIndex,
      bit: (ch === '1' ? 1 : 0) as 0 | 1,
      weight: signedMode && bitIndex === 7 ? -128 : rawWeight,
    };
  });

  return {
    clampedDecimal: clamped,
    binary8,
    octal: unsigned8.toString(8).padStart(3, '0'),
    hex: unsigned8.toString(16).toUpperCase().padStart(2, '0'),
    highNibble: binary8.slice(0, 4),
    lowNibble: binary8.slice(4, 8),
    signed8Value,
    unsigned8Value: unsigned8,
    bitWeights,
  };
}

export interface KMapSimplificationResult {
  activeMinterms: number[];
  canonicalSop: string;
  simplifiedSop: string;
  grid: Array<{ a: 0 | 1; bcLabel: string; mintermIndex: number; active: boolean }>;
}

/**
 * Computes exact minimal SOP for 3-variable Boolean function f(A, B, C)
 * where bit k of mask (0..7) indicates minterm m_k = 1.
 */
export function minimizeThreeVarKMap(mask: number): KMapSimplificationResult {
  const safeMask = mask & 0xff;
  const activeMinterms: number[] = [];
  for (let m = 0; m < 8; m++) {
    if ((safeMask >> m) & 1) activeMinterms.push(m);
  }

  const varName = (index: number, val: 0 | 1): string => {
    const names = ['A', 'B', 'C'];
    return val === 1 ? names[index] : `${names[index]}'`;
  };

  const canonicalTerms = activeMinterms.map((m) => {
    const a = ((m >> 2) & 1) as 0 | 1;
    const b = ((m >> 1) & 1) as 0 | 1;
    const c = (m & 1) as 0 | 1;
    return `${varName(0, a)}${varName(1, b)}${varName(2, c)}`;
  });

  // Gray code columns for BC: 00 (0), 01 (1), 11 (3), 10 (2)
  const grayBcOrder: Array<{ label: string; bcVal: number }> = [
    { label: '00', bcVal: 0 },
    { label: '01', bcVal: 1 },
    { label: '11', bcVal: 3 },
    { label: '10', bcVal: 2 },
  ];

  const grid: KMapSimplificationResult['grid'] = [];
  for (const a of [0, 1] as const) {
    for (const col of grayBcOrder) {
      const m = (a << 2) | col.bcVal;
      grid.push({
        a,
        bcLabel: col.label,
        mintermIndex: m,
        active: activeMinterms.includes(m),
      });
    }
  }

  let simplifiedSop = '0';
  if (activeMinterms.length === 8) {
    simplifiedSop = '1';
  } else if (activeMinterms.length > 0) {
    // Generate candidate implicants (triples of -1,0,1 meaning X,0,1), filter valid cover
    const implicants: Array<{ pattern: Array<-1 | 0 | 1>; covers: number[]; literalCount: number; expr: string }> = [];
    const choices: Array<-1 | 0 | 1> = [-1, 0, 1];
    for (const p0 of choices) {
      for (const p1 of choices) {
        for (const p2 of choices) {
          const pattern: Array<-1 | 0 | 1> = [p0, p1, p2];
          const covers: number[] = [];
          let valid = true;
          for (let m = 0; m < 8; m++) {
            const bits = [(m >> 2) & 1, (m >> 1) & 1, m & 1];
            const matches = pattern.every((pat, idx) => pat === -1 || pat === bits[idx]);
            if (matches) {
              if (!activeMinterms.includes(m)) {
                valid = false;
                break;
              }
              covers.push(m);
            }
          }
          if (valid && covers.length > 0) {
            const parts: string[] = [];
            pattern.forEach((pat, idx) => {
              if (pat === 0) parts.push(`${['A', 'B', 'C'][idx]}'`);
              if (pat === 1) parts.push(['A', 'B', 'C'][idx]);
            });
            implicants.push({
              pattern,
              covers,
              literalCount: parts.length,
              expr: parts.join('') || '1',
            });
          }
        }
      }
    }

    // Keep prime implicants (largest coverage / fewest literals)
    const primeImplicants = implicants.filter(
      (cand) =>
        !implicants.some(
          (other) =>
            other !== cand &&
            cand.covers.every((m) => other.covers.includes(m)) &&
            other.covers.length > cand.covers.length
        )
    );

    // Greedy exact cover starting with essential prime implicants
    const uncovered = new Set(activeMinterms);
    const chosen: typeof primeImplicants = [];

    for (const m of activeMinterms) {
      const owners = primeImplicants.filter((imp) => imp.covers.includes(m));
      if (owners.length === 1 && !chosen.includes(owners[0])) {
        chosen.push(owners[0]);
        owners[0].covers.forEach((cm) => uncovered.delete(cm));
      }
    }

    while (uncovered.size > 0) {
      const best = primeImplicants
        .slice()
        .sort((x, y) => {
          const xHits = x.covers.filter((m) => uncovered.has(m)).length;
          const yHits = y.covers.filter((m) => uncovered.has(m)).length;
          return yHits - xHits || x.literalCount - y.literalCount;
        })[0];
      if (!best) break;
      chosen.push(best);
      best.covers.forEach((cm) => uncovered.delete(cm));
    }

    simplifiedSop = chosen.map((c) => c.expr).join(' + ');
  }

  return {
    activeMinterms,
    canonicalSop: canonicalTerms.length > 0 ? canonicalTerms.join(' + ') : '0',
    simplifiedSop,
    grid,
  };
}

export type MathCurvePreset = 'quadratic' | 'cubic' | 'sine';

export interface MathCurveEvaluation {
  fx0: number;
  slopeAtX0: number;
  definiteIntegral0ToXEnd: number;
  formulaLabel: string;
  samples: Array<{ x: number; y: number }>;
}

export function evaluateMathCurve(
  preset: MathCurvePreset,
  a: number,
  b: number,
  x0: number,
  xEnd: number
): MathCurveEvaluation {
  const fn = (x: number): number => {
    if (preset === 'quadratic') return a * x * x + b;
    if (preset === 'cubic') return a * x * x * x + b * x;
    return a * Math.sin(x) + b;
  };

  const dfn = (x: number): number => {
    if (preset === 'quadratic') return 2 * a * x;
    if (preset === 'cubic') return 3 * a * x * x + b;
    return a * Math.cos(x);
  };

  const antideriv = (x: number): number => {
    if (preset === 'quadratic') return (a * x * x * x) / 3 + b * x;
    if (preset === 'cubic') return (a * Math.pow(x, 4)) / 4 + (b * x * x) / 2;
    return -a * Math.cos(x) + b * x;
  };

  const samples: Array<{ x: number; y: number }> = [];
  for (let i = -30; i <= 30; i += 2) {
    const x = i / 10;
    samples.push({ x, y: Number(fn(x).toFixed(3)) });
  }

  const formulaLabel =
    preset === 'quadratic'
      ? `f(x) = ${a}x^2 + ${b}`
      : preset === 'cubic'
        ? `f(x) = ${a}x^3 + ${b}x`
        : `f(x) = ${a}sin(x) + ${b}`;

  return {
    fx0: Number(fn(x0).toFixed(3)),
    slopeAtX0: Number(dfn(x0).toFixed(3)),
    definiteIntegral0ToXEnd: Number((antideriv(xEnd) - antideriv(0)).toFixed(3)),
    formulaLabel,
    samples,
  };
}

export interface MatrixAnalysisResult {
  determinant: number;
  trace: number;
  invertible: boolean;
  inverseMatrix: [[number, number], [number, number]] | null;
  eigenvaluesDescription: string;
}

export function analyzeTwoByTwoMatrix(
  a: number,
  b: number,
  c: number,
  d: number
): MatrixAnalysisResult {
  const determinant = a * d - b * c;
  const trace = a + d;
  const invertible = Math.abs(determinant) > 1e-9;

  const inverseMatrix: [[number, number], [number, number]] | null = invertible
    ? [
        [Number((d / determinant).toFixed(3)), Number((-b / determinant).toFixed(3))],
        [Number((-c / determinant).toFixed(3)), Number((a / determinant).toFixed(3))],
      ]
    : null;

  const discriminant = trace * trace - 4 * determinant;
  let eigenvaluesDescription = '';
  if (discriminant >= 0) {
    const root = Math.sqrt(discriminant);
    const l1 = Number(((trace + root) / 2).toFixed(3));
    const l2 = Number(((trace - root) / 2).toFixed(3));
    eigenvaluesDescription = `Real: lambda_1 = ${l1}, lambda_2 = ${l2}`;
  } else {
    const realPart = Number((trace / 2).toFixed(3));
    const imagPart = Number((Math.sqrt(-discriminant) / 2).toFixed(3));
    eigenvaluesDescription = `Complex conjugate: ${realPart} +/- ${imagPart}i`;
  }

  return {
    determinant: Number(determinant.toFixed(3)),
    trace: Number(trace.toFixed(3)),
    invertible,
    inverseMatrix,
    eigenvaluesDescription,
  };
}

export interface ByteInspectionEntry {
  index: number;
  hex: string;
  decimal: number;
  binary: string;
}

export function inspectMemoryBytes(text: string): ByteInspectionEntry[] {
  const encoder = new TextEncoder();
  const bytes = Array.from(encoder.encode(text || ''));
  return bytes.map((byteVal, idx) => ({
    index: idx,
    hex: byteVal.toString(16).toUpperCase().padStart(2, '0'),
    decimal: byteVal,
    binary: byteVal.toString(2).padStart(8, '0'),
  }));
}

export interface CpuCycleSnapshot {
  stepNumber: number;
  phase: 'IDLE' | 'FETCH' | 'DECODE' | 'EXECUTE' | 'HALTED';
  pc: number;
  ir: string;
  acc: number;
  statusNote: string;
  memory: Record<string, number>;
}

const SAMPLE_CPU_PROGRAM: Array<{ addr: number; instr: string }> = [
  { addr: 0, instr: 'LOAD 0x10' },
  { addr: 1, instr: 'ADD 0x11' },
  { addr: 2, instr: 'STORE 0x12' },
  { addr: 3, instr: 'HALT' },
];

export function stepFetchDecodeExecute(stepCount: number): CpuCycleSnapshot {
  const safeStep = Math.max(0, Math.min(12, Math.trunc(stepCount)));
  let pc = 0;
  let ir = '---';
  let acc = 0;
  let phase: CpuCycleSnapshot['phase'] = 'IDLE';
  let statusNote = 'Ready at PC = 0. Click Step Phase to begin Fetch–Decode–Execute.';
  const memory: Record<string, number> = {
    '0x10': 14,
    '0x11': 28,
    '0x12': 0,
  };

  for (let s = 1; s <= safeStep; s++) {
    const instrIdx = Math.floor((s - 1) / 3);
    const subPhase = (s - 1) % 3;
    const entry = SAMPLE_CPU_PROGRAM[instrIdx];
    if (!entry) break;

    if (subPhase === 0) {
      phase = 'FETCH';
      ir = entry.instr;
      pc = entry.addr + 1;
      statusNote = `FETCH: Loaded '${entry.instr}' from Mem[${entry.addr}] into IR; PC incremented to ${pc}.`;
    } else if (subPhase === 1) {
      phase = 'DECODE';
      statusNote = `DECODE: Control Unit decoded opcode '${entry.instr.split(' ')[0]}'.`;
    } else {
      phase = entry.instr === 'HALT' ? 'HALTED' : 'EXECUTE';
      if (entry.instr === 'LOAD 0x10') {
        acc = memory['0x10'];
        statusNote = `EXECUTE: Loaded Mem[0x10] (${acc}) into Accumulator.`;
      } else if (entry.instr === 'ADD 0x11') {
        acc += memory['0x11'];
        statusNote = `EXECUTE: ALU added Mem[0x11] (${memory['0x11']}); ACC = ${acc}.`;
      } else if (entry.instr === 'STORE 0x12') {
        memory['0x12'] = acc;
        statusNote = `EXECUTE: Stored ACC (${acc}) into Mem[0x12].`;
      } else if (entry.instr === 'HALT') {
        statusNote = 'HALTED: Program execution complete (Mem[0x12] = 42).';
      }
    }
  }

  return {
    stepNumber: safeStep,
    phase,
    pc,
    ir,
    acc,
    statusNote,
    memory,
  };
}

export function computeMemoryTrace(dividend: number, divisor: number) {
  const safeDivisor = divisor === 0 ? 1 : divisor;
  return {
    dividend,
    divisor: safeDivisor,
    integerQuotient: Math.trunc(dividend / safeDivisor),
    remainder: dividend % safeDivisor,
    doubleQuotient: Number((dividend / safeDivisor).toFixed(4)),
    stackLayout: [
      { name: 'char tag', sizeBytes: 1, address: '0x7ff0' },
      { name: 'int readings', sizeBytes: 4, address: '0x7ff4' },
      { name: 'int sensors', sizeBytes: 4, address: '0x7ff8' },
      { name: 'double avg', sizeBytes: 8, address: '0x8000' },
    ],
  };
}

export function computeLoopTrace(limit: number, inclusive: boolean) {
  const safeLimit = Math.max(1, Math.min(8, Math.trunc(limit)));
  const rows: Array<{ iteration: number; i: number; conditionOk: boolean; sumAfter: number }> = [];
  let sum = 0;
  let step = 0;
  for (let i = 1; inclusive ? i <= safeLimit : i < safeLimit; i++) {
    step += 1;
    sum += i;
    rows.push({
      iteration: step,
      i,
      conditionOk: true,
      sumAfter: sum,
    });
  }
  return { rows, finalSum: sum, totalIterations: rows.length };
}

export function computePointerTrace(xValue: number, offset: number) {
  const safeOffset = Math.max(0, Math.min(3, Math.trunc(offset)));
  const baseAddress = 4096; // 0x1000
  const arr = [xValue, xValue + 10, xValue + 20, xValue + 30];
  const pointedAddress = baseAddress + safeOffset * 4;
  return {
    baseHex: `0x${baseAddress.toString(16).toUpperCase()}`,
    pointedHex: `0x${pointedAddress.toString(16).toUpperCase()}`,
    dereferencedValue: arr[safeOffset],
    cells: arr.map((val, idx) => ({
      index: idx,
      addressHex: `0x${(baseAddress + idx * 4).toString(16).toUpperCase()}`,
      value: val,
      isSelected: idx === safeOffset,
    })),
  };
}
