import React, { useState } from 'react';
import { FlaskConical, RotateCcw } from 'lucide-react';
import type { InteractiveLabConfig } from '../types/engineering';
import {
  analyzeTwoByTwoMatrix,
  computeLoopTrace,
  computeMemoryTrace,
  computePointerTrace,
  convertNumberRepresentations,
  evaluateLogicGate,
  evaluateMathCurve,
  generateTruthTable,
  inspectMemoryBytes,
  minimizeThreeVarKMap,
  stepFetchDecodeExecute,
  type GateType,
  type MathCurvePreset,
} from '../engine/engineeringLabEngines';

export const InteractiveLabHost: React.FC<{ lab: InteractiveLabConfig }> = ({ lab }) => {
  // Digital Logic Gate State
  const [gate, setGate] = useState<GateType>((lab.defaultParams.gate as GateType) || 'XOR');
  const [inputA, setInputA] = useState<0 | 1>(Number(lab.defaultParams.inputA ?? 1) ? 1 : 0);
  const [inputB, setInputB] = useState<0 | 1>(Number(lab.defaultParams.inputB ?? 0) ? 1 : 0);

  // Number Systems State
  const [decimalInput, setDecimalInput] = useState<number>(Number(lab.defaultParams.value ?? 173));
  const [signedMode, setSignedMode] = useState<boolean>(Boolean(lab.defaultParams.signedMode ?? false));

  // K-Map State
  const [kmapMask, setKmapMask] = useState<number>(Number(lab.defaultParams.mask ?? 0b10110010));

  // Math Curve Plotter State
  const [curvePreset, setCurvePreset] = useState<MathCurvePreset>(
    (lab.defaultParams.curve as MathCurvePreset) || 'quadratic'
  );
  const [coeffA, setCoeffA] = useState<number>(Number(lab.defaultParams.a ?? 1));
  const [coeffB, setCoeffB] = useState<number>(Number(lab.defaultParams.b ?? 0));
  const [x0, setX0] = useState<number>(Number(lab.defaultParams.x0 ?? 1.5));
  const [xEnd, setXEnd] = useState<number>(Number(lab.defaultParams.xEnd ?? 2.0));

  // Matrix Lab State
  const [matA, setMatA] = useState<number>(Number(lab.defaultParams.a ?? 4));
  const [matB, setMatB] = useState<number>(Number(lab.defaultParams.b ?? 1));
  const [matC, setMatC] = useState<number>(Number(lab.defaultParams.c ?? 2));
  const [matD, setMatD] = useState<number>(Number(lab.defaultParams.d ?? 3));

  // Computer Fundamentals Byte & Fetch Cycle States
  const [memoryText, setMemoryText] = useState<string>(String(lab.defaultParams.text ?? 'GaonLabs'));
  const [cpuStep, setCpuStep] = useState<number>(0);

  // C Lab States
  const [cDividend, setCDividend] = useState<number>(Number(lab.defaultParams.intVal ?? 7));
  const [cDivisor, setCDivisor] = useState<number>(Number(lab.defaultParams.divisor ?? 2));
  const [loopLimit, setLoopLimit] = useState<number>(Number(lab.defaultParams.limit ?? 5));
  const [loopInclusive, setLoopInclusive] = useState<boolean>(
    Boolean(lab.defaultParams.inclusive ?? true)
  );
  const [ptrX, setPtrX] = useState<number>(Number(lab.defaultParams.x ?? 42));
  const [ptrOffset, setPtrOffset] = useState<number>(Number(lab.defaultParams.offset ?? 0));

  const handleReset = () => {
    setGate((lab.defaultParams.gate as GateType) || 'XOR');
    setInputA(Number(lab.defaultParams.inputA ?? 1) ? 1 : 0);
    setInputB(Number(lab.defaultParams.inputB ?? 0) ? 1 : 0);
    setDecimalInput(Number(lab.defaultParams.value ?? 173));
    setSignedMode(Boolean(lab.defaultParams.signedMode ?? false));
    setKmapMask(Number(lab.defaultParams.mask ?? 0b10110010));
    setCurvePreset((lab.defaultParams.curve as MathCurvePreset) || 'quadratic');
    setCoeffA(Number(lab.defaultParams.a ?? 1));
    setCoeffB(Number(lab.defaultParams.b ?? 0));
    setX0(Number(lab.defaultParams.x0 ?? 1.5));
    setXEnd(Number(lab.defaultParams.xEnd ?? 2.0));
    setMatA(Number(lab.defaultParams.a ?? 4));
    setMatB(Number(lab.defaultParams.b ?? 1));
    setMatC(Number(lab.defaultParams.c ?? 2));
    setMatD(Number(lab.defaultParams.d ?? 3));
    setMemoryText(String(lab.defaultParams.text ?? 'GaonLabs'));
    setCpuStep(0);
    setCDividend(Number(lab.defaultParams.intVal ?? 7));
    setCDivisor(Number(lab.defaultParams.divisor ?? 2));
    setLoopLimit(Number(lab.defaultParams.limit ?? 5));
    setLoopInclusive(Boolean(lab.defaultParams.inclusive ?? true));
    setPtrX(Number(lab.defaultParams.x ?? 42));
    setPtrOffset(Number(lab.defaultParams.offset ?? 0));
  };

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFECE6] pb-3.5">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#CEECDA] text-[#246A42] flex items-center justify-center shrink-0 mt-0.5">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold text-[#352F2A]">{lab.title}</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#CEECDA] text-[#246A42]">
                Live Client Simulation
              </span>
            </div>
            <p className="text-xs text-[#636160] mt-0.5">{lab.summary}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A] shrink-0 self-start sm:self-center"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Controls</span>
        </button>
      </div>

      {/* Engine Dispatch */}
      {lab.engineType === 'digital_logic_gates' && (() => {
        const out = evaluateLogicGate(gate, inputA, inputB);
        const rows = generateTruthTable(gate);
        const gates: GateType[] = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4">
              <div className="text-xs font-bold text-[#352F2A]">Select Gate & Inputs</div>
              <div className="flex flex-wrap gap-1.5">
                {gates.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGate(g)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      gate === g
                        ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                        : 'bg-[#FFFFFF] text-[#352F2A] border-[#EFECE6]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setInputA(inputA === 1 ? 0 : 1)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold border ${
                    inputA === 1
                      ? 'bg-[#CEECDA] text-[#246A42] border-[#A7DFC0]'
                      : 'bg-[#FFFFFF] text-[#636160] border-[#EFECE6]'
                  }`}
                >
                  Input A = {inputA}
                </button>
                <button
                  type="button"
                  onClick={() => setInputB(inputB === 1 ? 0 : 1)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold border ${
                    inputB === 1
                      ? 'bg-[#CEECDA] text-[#246A42] border-[#A7DFC0]'
                      : 'bg-[#FFFFFF] text-[#636160] border-[#EFECE6]'
                  }`}
                >
                  Input B = {inputB}
                </button>
                <div
                  className={`ml-auto px-4 py-2 rounded-xl text-xs font-extrabold border ${
                    out === 1
                      ? 'bg-[#FFEEDD] text-[#D47220] border-[#FA9C4D]'
                      : 'bg-[#F8F4EE] text-[#636160] border-[#EFECE6]'
                  }`}
                >
                  Output Y = {out}
                </div>
              </div>
            </div>

            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4">
              <div className="text-xs font-bold text-[#352F2A] mb-2">
                {gate} Truth Table (Active Row Highlighted)
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#EFECE6] text-[#9E9B97]">
                    <th className="py-1 text-left">A</th>
                    <th className="py-1 text-left">B</th>
                    <th className="py-1 text-right">Output Y</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const active = r.a === inputA && r.b === inputB;
                    return (
                      <tr
                        key={i}
                        className={`border-b border-[#EFECE6] last:border-b-0 ${
                          active ? 'bg-[#FFEEDD] font-extrabold text-[#D47220]' : 'text-[#352F2A]'
                        }`}
                      >
                        <td className="py-1.5 font-mono">{r.a}</td>
                        <td className="py-1.5 font-mono">{r.b}</td>
                        <td className="py-1.5 text-right font-mono">{r.out}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'digital_number_converter' && (() => {
        const res = convertNumberRepresentations(decimalInput, signedMode);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4">
              <label className="flex items-center gap-2 text-xs font-bold text-[#352F2A]">
                <span>Decimal Value:</span>
                <input
                  type="number"
                  min={signedMode ? -128 : 0}
                  max={signedMode ? 127 : 255}
                  value={decimalInput}
                  onChange={(e) => setDecimalInput(Number(e.target.value))}
                  className="w-24 px-2.5 py-1.5 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] font-mono text-xs"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#636160] cursor-pointer">
                <input
                  type="checkbox"
                  checked={signedMode}
                  onChange={(e) => setSignedMode(e.target.checked)}
                />
                <span>8-bit Two&apos;s Complement Signed Mode (-128 .. +127)</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Decimal</div>
                <div className="text-base font-extrabold font-mono text-[#352F2A] mt-0.5">
                  {res.clampedDecimal}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">8-Bit Binary</div>
                <div className="text-base font-extrabold font-mono text-[#D47220] mt-0.5">
                  {res.highNibble} {res.lowNibble}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Octal (Base 8)</div>
                <div className="text-base font-extrabold font-mono text-[#352F2A] mt-0.5">
                  0o{res.octal}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Hexadecimal</div>
                <div className="text-base font-extrabold font-mono text-[#246A42] mt-0.5">
                  0x{res.hex}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {res.bitWeights.map((b) => (
                <div
                  key={b.bitIndex}
                  className={`p-2 rounded-lg border text-center ${
                    b.bit === 1
                      ? 'bg-[#FFEEDD] border-[#FA9C4D] text-[#D47220]'
                      : 'bg-[#FBFAF9] border-[#EFECE6] text-[#9E9B97]'
                  }`}
                >
                  <div className="text-[10px] font-semibold">{b.weight}</div>
                  <div className="text-sm font-extrabold font-mono">{b.bit}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'digital_kmap_explorer' && (() => {
        const res = minimizeThreeVarKMap(kmapMask);
        const toggleBit = (m: number) => setKmapMask((prev) => prev ^ (1 << m));
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 space-y-3">
              <div className="text-xs font-bold text-[#352F2A]">
                Click Cells (Rows: A = 0,1 | Columns BC Gray Code: 00, 01, 11, 10)
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-xs text-center">
                <div className="font-bold text-[#9E9B97] py-1">A \ BC</div>
                {['00', '01', '11', '10'].map((bc) => (
                  <div key={bc} className="font-mono font-bold text-[#636160] py-1">
                    {bc}
                  </div>
                ))}
                {[0, 1].map((aRow) => (
                  <React.Fragment key={aRow}>
                    <div className="font-mono font-bold text-[#636160] py-2">{aRow}</div>
                    {res.grid
                      .filter((cell) => cell.a === aRow)
                      .map((cell) => (
                        <button
                          key={cell.mintermIndex}
                          type="button"
                          onClick={() => toggleBit(cell.mintermIndex)}
                          className={`py-2 rounded-lg border font-mono font-extrabold transition-colors ${
                            cell.active
                              ? 'bg-[#FFEEDD] border-[#FA9C4D] text-[#D47220]'
                              : 'bg-[#FFFFFF] border-[#EFECE6] text-[#9E9B97]'
                          }`}
                        >
                          {cell.active ? '1' : '0'}
                          <span className="block text-[9px] font-normal">m{cell.mintermIndex}</span>
                        </button>
                      ))}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Active Minterms</div>
                <div className="font-mono font-bold text-[#352F2A]">
                  Sigma m({res.activeMinterms.join(', ') || 'none'})
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-[#9E9B97]">Canonical SOP</div>
                <div className="font-mono text-[#636160] break-words">{res.canonicalSop}</div>
              </div>
              <div className="pt-2 border-t border-[#EFECE6]">
                <div className="text-[10px] font-bold uppercase text-[#246A42]">Minimised SOP</div>
                <div className="text-sm font-extrabold font-mono text-[#246A42]">
                  F(A,B,C) = {res.simplifiedSop}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'math_function_plotter' && (() => {
        const evalRes = evaluateMathCurve(curvePreset, coeffA, coeffB, x0, xEnd);
        const yVals = evalRes.samples.map((p) => p.y);
        const minY = Math.min(-2, ...yVals);
        const maxY = Math.max(2, ...yVals);
        const spanY = maxY - minY || 1;
        const points = evalRes.samples
          .map((p) => {
            const px = ((p.x + 3) / 6) * 280 + 20;
            const py = 130 - ((p.y - minY) / spanY) * 110;
            return `${px.toFixed(1)},${py.toFixed(1)}`;
          })
          .join(' ');

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {(['quadratic', 'cubic', 'sine'] as MathCurvePreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCurvePreset(p)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize border ${
                      curvePreset === p
                        ? 'bg-[#3D8BFF] text-white border-[#3D8BFF]'
                        : 'bg-[#FFFFFF] text-[#352F2A] border-[#EFECE6]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-bold text-[#636160]">Scale a = {coeffA}</span>
                  <input
                    type="range"
                    min={-3}
                    max={3}
                    step={0.5}
                    value={coeffA}
                    onChange={(e) => setCoeffA(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#636160]">Shift b = {coeffB}</span>
                  <input
                    type="range"
                    min={-3}
                    max={3}
                    step={0.5}
                    value={coeffB}
                    onChange={(e) => setCoeffB(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#636160]">Sample x0 = {x0}</span>
                  <input
                    type="range"
                    min={-2.5}
                    max={2.5}
                    step={0.5}
                    value={x0}
                    onChange={(e) => setX0(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#636160]">Integral Upper xEnd = {xEnd}</span>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.5}
                    value={xEnd}
                    onChange={(e) => setXEnd(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 font-mono">
                <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#9E9B97]">f(x0)</div>
                  <div className="font-extrabold text-[#352F2A]">{evalRes.fx0}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#9E9B97]">Slope f&apos;(x0)</div>
                  <div className="font-extrabold text-[#D47220]">{evalRes.slopeAtX0}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#EFECE6]">
                  <div className="text-[10px] text-[#9E9B97]">Integral [0..xEnd]</div>
                  <div className="font-extrabold text-[#246A42]">
                    {evalRes.definiteIntegral0ToXEnd}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 flex flex-col justify-between">
              <div className="text-xs font-extrabold font-mono text-[#352F2A]">{evalRes.formulaLabel}</div>
              <svg viewBox="0 0 320 150" className="w-full h-36 bg-[#FFFFFF] rounded-lg border border-[#EFECE6] mt-2">
                <line x1="20" y1="75" x2="300" y2="75" stroke="#E5E1DA" />
                <line x1="160" y1="10" x2="160" y2="140" stroke="#E5E1DA" />
                <polyline fill="none" stroke="#3D8BFF" strokeWidth="2.5" points={points} />
              </svg>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'math_matrix_lab' && (() => {
        const mRes = analyzeTwoByTwoMatrix(matA, matB, matC, matD);
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 space-y-3">
              <div className="font-bold text-[#352F2A]">Edit 2×2 Matrix A</div>
              <div className="grid grid-cols-2 gap-2 max-w-[200px]">
                {[
                  { val: matA, set: setMatA, label: 'a11' },
                  { val: matB, set: setMatB, label: 'a12' },
                  { val: matC, set: setMatC, label: 'a21' },
                  { val: matD, set: setMatD, label: 'a22' },
                ].map((cell) => (
                  <input
                    key={cell.label}
                    type="number"
                    value={cell.val}
                    aria-label={cell.label}
                    onChange={(e) => cell.set(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] font-mono text-center font-bold"
                  />
                ))}
              </div>
            </div>

            <div className="bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-4 space-y-2 font-mono">
              <div>det(A) = <span className="font-extrabold text-[#352F2A]">{mRes.determinant}</span></div>
              <div>Trace(A) = <span className="font-extrabold text-[#352F2A]">{mRes.trace}</span></div>
              <div>
                Invertible:{' '}
                <span className={`font-extrabold ${mRes.invertible ? 'text-[#246A42]' : 'text-[#D47220]'}`}>
                  {mRes.invertible ? 'YES (det != 0)' : 'NO (Singular Matrix)'}
                </span>
              </div>
              <div>Eigenvalues: <span className="font-bold text-[#352F2A]">{mRes.eigenvaluesDescription}</span></div>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'computer_binary_memory' && (() => {
        const bytes = inspectMemoryBytes(memoryText);
        return (
          <div className="space-y-3 text-xs">
            <label className="flex flex-col sm:flex-row sm:items-center gap-2 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3.5">
              <span className="font-bold text-[#352F2A]">Input Text (UTF-8):</span>
              <input
                type="text"
                maxLength={24}
                value={memoryText}
                onChange={(e) => setMemoryText(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] font-mono"
              />
              <span className="text-[11px] font-bold text-[#636160]">
                Total Size: {bytes.length} byte(s)
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              {bytes.map((b) => (
                <div
                  key={b.index}
                  className="px-2.5 py-2 rounded-xl border border-[#EFECE6] bg-[#FBFAF9] font-mono text-center"
                >
                  <div className="text-[10px] text-[#9E9B97]">Byte {b.index}</div>
                  <div className="font-extrabold text-[#D47220]">0x{b.hex}</div>
                  <div className="text-[10px] text-[#636160]">{b.binary}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'computer_fetch_cycle' && (() => {
        const snap = stepFetchDecodeExecute(cpuStep);
        return (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={cpuStep >= 12}
                onClick={() => setCpuStep((s) => Math.min(12, s + 1))}
                className="px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] disabled:opacity-50 text-white font-bold"
              >
                Step Phase ({cpuStep}/12)
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-[#EEF4FF] text-[#2463EB] font-extrabold font-mono">
                Phase: {snap.phase}
              </span>
              <span className="text-[#352F2A] font-semibold">{snap.statusNote}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">PC (Program Counter)</div>
                <div className="text-base font-extrabold text-[#352F2A]">{snap.pc}</div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">IR (Instruction Reg)</div>
                <div className="text-sm font-extrabold text-[#D47220]">{snap.ir}</div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">ACC (Accumulator)</div>
                <div className="text-base font-extrabold text-[#246A42]">{snap.acc}</div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">Mem[0x12] Result</div>
                <div className="text-base font-extrabold text-[#352F2A]">{snap.memory['0x12']}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'c_memory_trace' && (() => {
        const res = computeMemoryTrace(cDividend, cDivisor);
        return (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-4 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3.5">
              <label className="flex items-center gap-2 font-bold">
                <span>int readings =</span>
                <input
                  type="number"
                  value={cDividend}
                  onChange={(e) => setCDividend(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded border border-[#EFECE6] bg-white font-mono"
                />
              </label>
              <label className="flex items-center gap-2 font-bold">
                <span>int sensors =</span>
                <input
                  type="number"
                  value={cDivisor}
                  onChange={(e) => setCDivisor(Number(e.target.value) || 1)}
                  className="w-20 px-2 py-1 rounded border border-[#EFECE6] bg-white font-mono"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">readings / sensors (int)</div>
                <div className="text-base font-extrabold text-[#D47220]">{res.integerQuotient}</div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">readings % sensors</div>
                <div className="text-base font-extrabold text-[#352F2A]">{res.remainder}</div>
              </div>
              <div className="p-3 rounded-xl border border-[#EFECE6] bg-[#FBFAF9]">
                <div className="text-[10px] text-[#9E9B97]">(double)readings / sensors</div>
                <div className="text-base font-extrabold text-[#246A42]">{res.doubleQuotient}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'c_loop_stepper' && (() => {
        const res = computeLoopTrace(loopLimit, loopInclusive);
        return (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3.5">
              <label className="flex items-center gap-2 font-bold">
                <span>Limit N = {loopLimit}</span>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={loopLimit}
                  onChange={(e) => setLoopLimit(Number(e.target.value))}
                />
              </label>
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={loopInclusive}
                  onChange={(e) => setLoopInclusive(e.target.checked)}
                />
                <span>Use inclusive condition (i &lt;= N vs i &lt; N)</span>
              </label>
              <span className="ml-auto font-mono font-extrabold text-[#246A42]">
                Final sum = {res.finalSum} ({res.totalIterations} passes)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono">
                <thead>
                  <tr className="border-b border-[#EFECE6] text-[#9E9B97]">
                    <th className="py-1 text-left">Pass</th>
                    <th className="py-1 text-left">Index i</th>
                    <th className="py-1 text-right">sum += i</th>
                  </tr>
                </thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.iteration} className="border-b border-[#EFECE6]">
                      <td className="py-1">#{r.iteration}</td>
                      <td className="py-1">{r.i}</td>
                      <td className="py-1 text-right font-bold">{r.sumAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {lab.engineType === 'c_pointer_visualizer' && (() => {
        const res = computePointerTrace(ptrX, ptrOffset);
        return (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 bg-[#FBFAF9] rounded-xl border border-[#EFECE6] p-3.5">
              <label className="flex items-center gap-2 font-bold">
                <span>Base a[0] =</span>
                <input
                  type="number"
                  value={ptrX}
                  onChange={(e) => setPtrX(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded border border-[#EFECE6] bg-white font-mono"
                />
              </label>
              <label className="flex items-center gap-2 font-bold">
                <span>Pointer offset (p + {ptrOffset})</span>
                <input
                  type="range"
                  min={0}
                  max={3}
                  value={ptrOffset}
                  onChange={(e) => setPtrOffset(Number(e.target.value))}
                />
              </label>
              <div className="ml-auto font-mono font-extrabold text-[#D47220]">
                p = {res.pointedHex} | *p = {res.dereferencedValue}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
              {res.cells.map((c) => (
                <div
                  key={c.index}
                  className={`p-3 rounded-xl border ${
                    c.isSelected
                      ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                      : 'bg-[#FBFAF9] border-[#EFECE6]'
                  }`}
                >
                  <div className="text-[10px] text-[#9E9B97]">
                    a[{c.index}] @ {c.addressHex}
                  </div>
                  <div className="text-base font-extrabold text-[#352F2A]">{c.value}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <p className="text-[11px] text-[#636160] bg-[#FAF5EF] px-3 py-2 rounded-xl border border-[#FFD9B8]/60">
        <span className="font-bold text-[#D47220]">Lab Guide:</span> {lab.guidedPrompt}
      </p>
    </div>
  );
};
