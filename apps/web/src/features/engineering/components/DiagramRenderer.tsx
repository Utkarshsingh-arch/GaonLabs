import React from 'react';
import type { DiagramSpec } from '../types/engineering';

export const DiagramRenderer: React.FC<{ diagram: DiagramSpec }> = ({ diagram }) => {
  return (
    <div className="rounded-2xl border border-[#EFECE6] bg-[#FAF5EF]/60 p-4 space-y-2.5">
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#D47220]">
        Concept Diagram
      </div>

      <div className="bg-[#FFFFFF] rounded-xl border border-[#EFECE6] p-3 overflow-x-auto">
        {diagram.type === 'algorithm_flow' && (
          <svg viewBox="0 0 640 140" className="w-full max-w-2xl mx-auto h-32">
            <rect x="20" y="45" width="110" height="44" rx="22" fill="#FFEEDD" stroke="#FA9C4D" strokeWidth="2" />
            <text x="75" y="72" textAnchor="middle" fontSize="12" fontWeight="700" fill="#352F2A">Read A, B</text>
            <line x1="130" y1="67" x2="175" y2="67" stroke="#9E9B97" strokeWidth="2" />
            <polygon points="245,25 320,67 245,109 170,67" fill="#EEF4FF" stroke="#3D8BFF" strokeWidth="2" />
            <text x="245" y="71" textAnchor="middle" fontSize="12" fontWeight="700" fill="#352F2A">A &gt; B ?</text>
            <line x1="320" y1="67" x2="380" y2="38" stroke="#48AF76" strokeWidth="2" />
            <text x="348" y="44" fontSize="10" fontWeight="700" fill="#246A42">YES</text>
            <rect x="380" y="16" width="120" height="40" rx="8" fill="#CEECDA" stroke="#48AF76" strokeWidth="2" />
            <text x="440" y="40" textAnchor="middle" fontSize="12" fontWeight="700" fill="#246A42">Max = A</text>
            <line x1="320" y1="67" x2="380" y2="96" stroke="#FA9C4D" strokeWidth="2" />
            <text x="348" y="96" fontSize="10" fontWeight="700" fill="#D47220">NO</text>
            <rect x="380" y="76" width="120" height="40" rx="8" fill="#FFEEDD" stroke="#FA9C4D" strokeWidth="2" />
            <text x="440" y="100" textAnchor="middle" fontSize="12" fontWeight="700" fill="#D47220">Max = B</text>
            <rect x="530" y="45" width="90" height="44" rx="22" fill="#F8F4EE" stroke="#636160" strokeWidth="2" />
            <text x="575" y="72" textAnchor="middle" fontSize="12" fontWeight="700" fill="#352F2A">Print Max</text>
            <line x1="500" y1="36" x2="530" y2="62" stroke="#9E9B97" strokeWidth="2" />
            <line x1="500" y1="96" x2="530" y2="72" stroke="#9E9B97" strokeWidth="2" />
          </svg>
        )}

        {diagram.type === 'c_compilation_pipeline' && (
          <svg viewBox="0 0 660 110" className="w-full max-w-2xl mx-auto h-28">
            {[
              { x: 15, label: 'source.c', sub: 'C Source', fill: '#FFEEDD', stroke: '#FA9C4D' },
              { x: 145, label: 'Preprocessor', sub: '#include (.i)', fill: '#FAF5EF', stroke: '#D47220' },
              { x: 280, label: 'Compiler', sub: 'Assembly (.s)', fill: '#EEF4FF', stroke: '#3D8BFF' },
              { x: 415, label: 'Assembler', sub: 'Object (.o)', fill: '#F3EEFF', stroke: '#9C6ADE' },
              { x: 545, label: 'Linker', sub: 'a.out / .exe', fill: '#CEECDA', stroke: '#48AF76' },
            ].map((stage, i) => (
              <g key={stage.label}>
                <rect x={stage.x} y="24" width="105" height="58" rx="10" fill={stage.fill} stroke={stage.stroke} strokeWidth="2" />
                <text x={stage.x + 52} y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">
                  {stage.label}
                </text>
                <text x={stage.x + 52} y="67" textAnchor="middle" fontSize="10" fill="#636160">
                  {stage.sub}
                </text>
                {i < 4 && (
                  <line x1={stage.x + 105} y1="53" x2={stage.x + 130} y2="53" stroke="#9E9B97" strokeWidth="2" />
                )}
              </g>
            ))}
          </svg>
        )}

        {diagram.type === 'memory_layout' && (
          <svg viewBox="0 0 620 110" className="w-full max-w-2xl mx-auto h-28">
            <rect x="20" y="25" width="90" height="56" rx="8" fill="#FFEEDD" stroke="#FA9C4D" strokeWidth="2" />
            <text x="65" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">char c (1B)</text>
            <text x="65" y="67" textAnchor="middle" fontSize="10" fill="#636160">0x7ff0</text>
            <rect x="125" y="25" width="140" height="56" rx="8" fill="#EEF4FF" stroke="#3D8BFF" strokeWidth="2" />
            <text x="195" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">int readings (4B)</text>
            <text x="195" y="67" textAnchor="middle" fontSize="10" fill="#636160">0x7ff4 .. 0x7ff7</text>
            <rect x="280" y="25" width="140" height="56" rx="8" fill="#EEF4FF" stroke="#3D8BFF" strokeWidth="2" />
            <text x="350" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">int sensors (4B)</text>
            <text x="350" y="67" textAnchor="middle" fontSize="10" fill="#636160">0x7ff8 .. 0x7ffb</text>
            <rect x="435" y="25" width="165" height="56" rx="8" fill="#CEECDA" stroke="#48AF76" strokeWidth="2" />
            <text x="517" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#246A42">double avg (8B)</text>
            <text x="517" y="67" textAnchor="middle" fontSize="10" fill="#246A42">0x8000 .. 0x8007</text>
          </svg>
        )}

        {(diagram.type === 'calculus_slope' || diagram.type === 'matrix_transform') && (
          <svg viewBox="0 0 600 130" className="w-full max-w-xl mx-auto h-32">
            <line x1="50" y1="105" x2="560" y2="105" stroke="#9E9B97" strokeWidth="1.5" />
            <line x1="80" y1="15" x2="80" y2="115" stroke="#9E9B97" strokeWidth="1.5" />
            <path d="M 80 102 Q 240 95 450 25" fill="none" stroke="#3D8BFF" strokeWidth="3" />
            <line x1="170" y1="96" x2="390" y2="30" stroke="#FA9C4D" strokeWidth="2" strokeDasharray="5 4" />
            <circle cx="280" cy="63" r="5" fill="#FA9C4D" />
            <text x="295" y="74" fontSize="11" fontWeight="700" fill="#D47220">Tangent Slope = f'(x0)</text>
          </svg>
        )}

        {(diagram.type === 'logic_gate_circuit' || diagram.type === 'number_conversion_ladder') && (
          <svg viewBox="0 0 600 120" className="w-full max-w-xl mx-auto h-28">
            <rect x="30" y="20" width="90" height="30" rx="6" fill="#FAF5EF" stroke="#D47220" strokeWidth="1.5" />
            <text x="75" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">Input A, B</text>
            <line x1="120" y1="35" x2="210" y2="35" stroke="#636160" strokeWidth="2" />
            <rect x="210" y="18" width="110" height="36" rx="8" fill="#CEECDA" stroke="#48AF76" strokeWidth="2" />
            <text x="265" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fill="#246A42">AND Stage</text>
            <line x1="320" y1="36" x2="400" y2="55" stroke="#636160" strokeWidth="2" />
            <rect x="210" y="68" width="110" height="34" rx="8" fill="#EEF4FF" stroke="#3D8BFF" strokeWidth="2" />
            <text x="265" y="89" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">NOT(C) Stage</text>
            <line x1="320" y1="85" x2="400" y2="62" stroke="#636160" strokeWidth="2" />
            <rect x="400" y="38" width="150" height="42" rx="10" fill="#FFEEDD" stroke="#FA9C4D" strokeWidth="2" />
            <text x="475" y="63" textAnchor="middle" fontSize="11" fontWeight="700" fill="#D47220">OR Output Y</text>
          </svg>
        )}

        {(diagram.type === 'von_neumann_architecture' || diagram.type === 'cpu_cycle') && (
          <svg viewBox="0 0 640 130" className="w-full max-w-2xl mx-auto h-32">
            <rect x="20" y="35" width="105" height="60" rx="10" fill="#FAF5EF" stroke="#EFECE6" strokeWidth="2" />
            <text x="72" y="69" textAnchor="middle" fontSize="11" fontWeight="700" fill="#352F2A">Input / Output</text>
            <line x1="125" y1="65" x2="180" y2="65" stroke="#9E9B97" strokeWidth="2" />
            <rect x="180" y="18" width="230" height="94" rx="12" fill="#F3EEFF" stroke="#9C6ADE" strokeWidth="2" />
            <text x="295" y="38" textAnchor="middle" fontSize="11" fontWeight="800" fill="#6E41B8">CPU</text>
            <rect x="195" y="48" width="92" height="50" rx="8" fill="#FFFFFF" stroke="#9C6ADE" />
            <text x="241" y="77" textAnchor="middle" fontSize="10" fontWeight="700" fill="#352F2A">Control Unit</text>
            <rect x="303" y="48" width="92" height="50" rx="8" fill="#FFFFFF" stroke="#9C6ADE" />
            <text x="349" y="77" textAnchor="middle" fontSize="10" fontWeight="700" fill="#352F2A">ALU + Regs</text>
            <line x1="410" y1="65" x2="470" y2="65" stroke="#9E9B97" strokeWidth="2" />
            <rect x="470" y="30" width="145" height="70" rx="10" fill="#CEECDA" stroke="#48AF76" strokeWidth="2" />
            <text x="542" y="61" textAnchor="middle" fontSize="11" fontWeight="700" fill="#246A42">Main Memory</text>
            <text x="542" y="79" textAnchor="middle" fontSize="10" fill="#246A42">Code + Data</text>
          </svg>
        )}
      </div>

      <p className="text-[11px] text-[#636160] italic">{diagram.caption}</p>
    </div>
  );
};
