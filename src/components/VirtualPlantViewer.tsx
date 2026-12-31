import React from 'react';
import type { PlcMemory } from '../plc/types';
import type { PlantSceneId } from '../utils/api';

interface VirtualPlantViewerProps {
  scene: PlantSceneId;
  memory: PlcMemory;
  onToggleInput?: (address: string) => void;
  compact?: boolean;
}

export const PLANT_SCENE_OPTIONS: { id: PlantSceneId; label: string }[] = [
  { id: 'motor', label: '3-Phase Motor' },
  { id: 'conveyor', label: 'Conveyor Belt' },
  { id: 'traffic', label: 'Traffic Light' },
  { id: 'tank', label: 'Water Tank' },
  { id: 'bottle', label: 'Bottle Filler' },
  { id: 'sorter', label: 'Sorting Line' },
  { id: 'sequence', label: '3-Motor Sequence' },
];

/**
 * Interactive virtual plant visualizer driven strictly by real simulated PLC
 * outputs (Q0.x) and inputs (I0.x). Never toggles outputs randomly.
 */
export const VirtualPlantViewer: React.FC<VirtualPlantViewerProps> = ({
  scene,
  memory,
  onToggleInput,
  compact = false,
}) => {
  const q0 = Boolean(memory.outputs['Q0.0']);
  const q1 = Boolean(memory.outputs['Q0.1']);
  const q2 = Boolean(memory.outputs['Q0.2']);
  const i0 = Boolean(memory.inputs['I0.0']);
  const i1 = Boolean(memory.inputs['I0.1']);
  const i2 = Boolean(memory.inputs['I0.2']);
  const i3 = Boolean(memory.inputs['I0.3']);
  const iw0 = memory.analogInputs['IW0'] ?? 0;

  // Deterministic tank visual level derived from analog IW0 if > 0 or discrete switches/pump
  const computedTankPct =
    iw0 > 0
      ? Math.max(0, Math.min(100, Math.round(iw0 / 10)))
      : i1
        ? 92
        : q0
          ? 64
          : i0
            ? 18
            : 45;

  const tankFillHeight = Math.round((computedTankPct / 100) * 104);
  const tankFillY = 148 - tankFillHeight;

  const toggleBtn = (addr: string, label: string, active: boolean) =>
    onToggleInput ? (
      <button
        type="button"
        onClick={() => onToggleInput(addr)}
        className={`rounded-md border px-2 py-1 font-mono text-[10px] font-medium transition ${
          active
            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
            : 'border-[#22262F] bg-[#07080A] text-[#9BA1AE] hover:border-[#38BDF8]/50 hover:text-[#F4F7FB]'
        }`}
      >
        {addr}: {label} {active ? 'ON' : 'OFF'}
      </button>
    ) : null;

  return (
    <div className="rounded-xl border border-[#22262F] bg-[#07080A] overflow-hidden">
      <div className={compact ? 'p-2.5' : 'p-3.5'}>
        <svg
          viewBox="0 0 360 180"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Virtual ${scene} plant simulation driven by PLC outputs`}
          fill="none"
        >
          <rect x="2" y="2" width="356" height="176" rx="8" fill="#0A0C10" stroke="#1B1F27" />

          {scene === 'motor' && (
            <g>
              {/* Status lamps */}
              <circle cx="56" cy="48" r="10" fill={q0 ? '#38BDF8' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="56" y="72" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.0 RUN
              </text>
              <circle cx="56" cy="108" r="10" fill={q1 ? '#FF9F1C' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="56" y="132" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.1 AUX/REV
              </text>
              <circle cx="304" cy="48" r="10" fill={q2 ? '#EF4444' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="304" y="72" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.2 FAULT
              </text>

              {/* Motor body */}
              <rect
                x="118"
                y="34"
                width="124"
                height="96"
                rx="14"
                fill="#111318"
                stroke={q0 ? '#38BDF8' : q1 ? '#FF9F1C' : q2 ? '#EF4444' : '#2A2F3A'}
                strokeWidth="2.2"
              />
              {/* Cooling fins */}
              <line x1="130" y1="26" x2="230" y2="26" stroke="#2A2F3A" strokeWidth="3" strokeLinecap="round" />
              <rect x="136" y="130" width="22" height="12" rx="2" fill="#22262F" />
              <rect x="202" y="130" width="22" height="12" rx="2" fill="#22262F" />

              {/* Rotor */}
              <g transform="translate(180, 82)">
                <g className={q0 || q1 ? 'anim-motor-spin' : undefined}>
                  <circle r="30" stroke={q0 ? '#38BDF8' : q1 ? '#FF9F1C' : '#475569'} strokeWidth="3" strokeDasharray="16 8" />
                  <line x1="-20" y1="0" x2="20" y2="0" stroke="#F4F7FB" strokeWidth="3" strokeLinecap="round" />
                  <line x1="0" y1="-20" x2="0" y2="20" stroke="#F4F7FB" strokeWidth="3" strokeLinecap="round" />
                </g>
                <circle r="6" fill={q0 ? '#38BDF8' : q1 ? '#FF9F1C' : '#7E8594'} />
              </g>
              <text x="180" y="162" textAnchor="middle" fill={q0 ? '#38BDF8' : q1 ? '#FF9F1C' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="11">
                {q2 ? 'TRIPPED · OVERLOAD' : q0 ? 'RUNNING · 1450 RPM' : q1 ? 'AUX / REVERSE ACTIVE' : 'STOPPED · 0 RPM'}
              </text>
            </g>
          )}

          {scene === 'conveyor' && (
            <g>
              {/* Sensor */}
              <rect x="128" y="34" width="24" height="18" rx="3" fill="#111318" stroke={i2 ? '#38BDF8' : '#475569'} strokeWidth="1.5" />
              <text x="140" y="26" textAnchor="middle" fill={i2 ? '#38BDF8' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="9">
                PROX I0.2
              </text>
              {i2 && <line x1="140" y1="52" x2="140" y2="96" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 3" />}

              {/* Pusher */}
              <rect x="176" y="34" width="28" height="24" rx="4" fill="#111318" stroke={q1 ? '#FF9F1C' : '#475569'} strokeWidth="1.5" />
              <text x="190" y="26" textAnchor="middle" fill={q1 ? '#FF9F1C' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="9">
                PUSH Q0.1
              </text>
              <rect x="187" y="58" width="6" height={q1 ? 30 : 10} fill="#9BA1AE" />
              <rect x="180" y={q1 ? 86 : 66} width="20" height="6" rx="1.5" fill={q1 ? '#FF9F1C' : '#475569'} />

              {/* Batch Full Lamp */}
              <circle cx="308" cy="44" r="10" fill={q2 ? '#FF9F1C' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="308" y="68" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.2 FULL
              </text>

              {/* Part box (moves to sensor when I0.2 ON) */}
              <rect x={i2 ? 122 : 52} y="76" width="34" height="22" rx="4" fill="#FF9F1C" fillOpacity={i2 || q0 ? '1' : '0.45'} />

              {/* Belt */}
              <rect x="34" y="100" width="236" height="24" rx="12" fill="#111318" stroke={q0 ? '#38BDF8' : '#2A2F3A'} strokeWidth="2" />
              <line
                x1="50"
                y1="112"
                x2="254"
                y2="112"
                stroke={q0 ? '#38BDF8' : '#475569'}
                strokeWidth="3"
                strokeDasharray="10 22"
                strokeLinecap="round"
                className={q0 ? 'anim-belt-scroll' : undefined}
              />
              {/* Drive motor */}
              <g transform="translate(308, 112)">
                <circle r="18" fill="#111318" stroke={q0 ? '#38BDF8' : '#475569'} strokeWidth="2" />
                <g className={q0 ? 'anim-motor-spin' : undefined}>
                  <line x1="-10" y1="0" x2="10" y2="0" stroke="#F4F7FB" strokeWidth="2" />
                  <line x1="0" y1="-10" x2="0" y2="10" stroke="#F4F7FB" strokeWidth="2" />
                </g>
              </g>
              <text x="180" y="156" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="11">
                BELT: <tspan fill={q0 ? '#38BDF8' : '#7E8594'}>{q0 ? 'RUNNING' : 'STOPPED'}</tspan> · COUNT:{' '}
                <tspan fill="#FF9F1C">{Object.values(memory.counters)[0]?.cv ?? 0}</tspan>
              </text>
            </g>
          )}

          {scene === 'traffic' && (
            <g>
              {/* Pole */}
              <rect x="174" y="142" width="12" height="26" fill="#2A2F3A" />
              {/* Housing */}
              <rect x="142" y="18" width="76" height="128" rx="14" fill="#111318" stroke="#2A2F3A" strokeWidth="2" />
              {/* Red */}
              <circle cx="180" cy="44" r="15" fill={q0 ? '#EF4444' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="234" y="48" fill={q0 ? '#EF4444' : '#7E8594'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                Q0.0 RED
              </text>
              {/* Yellow */}
              <circle cx="180" cy="82" r="15" fill={q1 ? '#FF9F1C' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="234" y="86" fill={q1 ? '#FF9F1C' : '#7E8594'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                Q0.1 YELLOW
              </text>
              {/* Green */}
              <circle cx="180" cy="120" r="15" fill={q2 ? '#22C55E' : '#1E293B'} stroke="#2A2F3A" strokeWidth="1.5" />
              <text x="234" y="124" fill={q2 ? '#22C55E' : '#7E8594'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                Q0.2 GREEN
              </text>
              <text x="58" y="86" fill={i0 ? '#38BDF8' : '#7E8594'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                {i0 ? 'AUTO ON' : 'DISABLED'}
              </text>
            </g>
          )}

          {scene === 'tank' && (
            <g>
              {/* Inlet pipe & pump */}
              <path d="M52 126 V46 H134 V56" stroke={q0 ? '#38BDF8' : '#2A2F3A'} strokeWidth="6" strokeLinejoin="round" />
              {q0 && (
                <path
                  d="M52 126 V46 H134"
                  stroke="#F4F7FB"
                  strokeWidth="2"
                  strokeDasharray="6 10"
                  className="anim-signal-medium"
                />
              )}
              <circle cx="52" cy="128" r="18" fill="#111318" stroke={q0 ? '#38BDF8' : '#475569'} strokeWidth="2" />
              <text x="52" y="132" textAnchor="middle" fill={q0 ? '#38BDF8' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                P1
              </text>
              <text x="52" y="160" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.0 {q0 ? 'ON' : 'OFF'}
              </text>

              {/* Tank vessel */}
              <rect x="116" y="42" width="128" height="108" rx="8" fill="#111318" stroke="#475569" strokeWidth="2" />
              <rect x="118" y={tankFillY} width="124" height={tankFillHeight} rx="6" fill="#38BDF8" fillOpacity="0.45" />
              <text x="180" y="102" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
                {computedTankPct}%
              </text>

              {/* High / Low level probes */}
              <line x1="244" y1="58" x2="262" y2="58" stroke={i1 ? '#FF9F1C' : '#475569'} strokeWidth="2.5" />
              <text x="268" y="61" fill={i1 ? '#FF9F1C' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="9">
                HI (I0.1)
              </text>
              <line x1="244" y1="130" x2="262" y2="130" stroke={i0 ? '#EF4444' : '#475569'} strokeWidth="2.5" />
              <text x="268" y="133" fill={i0 ? '#EF4444' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="9">
                LO (I0.0)
              </text>
              {/* Status lamps */}
              <circle cx="290" cy="90" r="7" fill={q1 ? '#FF9F1C' : '#1E293B'} stroke="#2A2F3A" />
              <text x="304" y="93" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.1
              </text>
              <circle cx="290" cy="110" r="7" fill={q2 ? '#EF4444' : '#1E293B'} stroke="#2A2F3A" />
              <text x="304" y="113" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
                Q0.2
              </text>
            </g>
          )}

          {scene === 'bottle' && (
            <g>
              {/* Nozzle */}
              <rect x="166" y="18" width="28" height="24" rx="4" fill="#111318" stroke={q1 ? '#38BDF8' : '#475569'} strokeWidth="1.5" />
              <polygon points="175,42 185,42 182,54 178,54" fill={q1 ? '#38BDF8' : '#7E8594'} />
              {q1 && <line x1="180" y1="54" x2="180" y2="108" stroke="#38BDF8" strokeWidth="3.5" strokeDasharray="5 4" className="anim-signal-medium" />}
              <text x="210" y="34" fill={q1 ? '#38BDF8' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="9">
                VALVE Q0.1
              </text>

              {/* Bottle */}
              <g transform={`translate(${i2 ? 166 : 80}, 70)`}>
                <rect x="9" y="0" width="10" height="10" rx="1.5" fill="#111318" stroke="#9BA1AE" strokeWidth="1.5" />
                <rect x="2" y="10" width="24" height="36" rx="4" fill="#111318" stroke="#9BA1AE" strokeWidth="1.5" />
                {(q1 || q2) && (
                  <rect x="4" y={q2 ? 16 : 28} width="20" height={q2 ? 28 : 16} rx="2" fill="#38BDF8" fillOpacity="0.65" />
                )}
              </g>

              {/* Belt */}
              <rect x="36" y="118" width="288" height="20" rx="10" fill="#111318" stroke={q0 ? '#38BDF8' : '#2A2F3A'} strokeWidth="2" />
              <line
                x1="50"
                y1="128"
                x2="310"
                y2="128"
                stroke={q0 ? '#38BDF8' : '#475569'}
                strokeWidth="2.5"
                strokeDasharray="10 22"
                className={q0 ? 'anim-belt-scroll' : undefined}
              />
              <text x="180" y="160" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10">
                {q1 ? 'FILLING BOTTLE...' : q2 ? 'FILL COMPLETE (Q0.2)' : q0 ? 'CONVEYOR RUNNING' : 'IDLE'}
              </text>
            </g>
          )}

          {scene === 'sorter' && (
            <g>
              {/* Main conveyor */}
              <rect x="30" y="64" width="300" height="22" rx="11" fill="#111318" stroke={q0 ? '#38BDF8' : '#2A2F3A'} strokeWidth="2" />
              <line
                x1="46"
                y1="75"
                x2="314"
                y2="75"
                stroke={q0 ? '#38BDF8' : '#475569'}
                strokeWidth="2.5"
                strokeDasharray="10 22"
                className={q0 ? 'anim-belt-scroll' : undefined}
              />
              {/* Sensors */}
              <rect x="92" y="34" width="18" height="16" rx="2" fill="#111318" stroke={i2 ? '#38BDF8' : '#475569'} />
              <text x="101" y="28" textAnchor="middle" fill={i2 ? '#38BDF8' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="8">
                PHOTO I0.2
              </text>
              <rect x="134" y="34" width="18" height="16" rx="2" fill="#111318" stroke={i3 ? '#FF9F1C' : '#475569'} />
              <text x="143" y="28" textAnchor="middle" fill={i3 ? '#FF9F1C' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="8">
                METAL I0.3
              </text>
              {/* Bins */}
              <rect x="166" y="114" width="64" height="42" rx="6" fill="#111318" stroke={q1 ? '#FF9F1C' : '#2A2F3A'} strokeWidth="2" />
              <text x="198" y="139" textAnchor="middle" fill={q1 ? '#FF9F1C' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                BIN A · Q0.1
              </text>
              <line x1="198" y1="86" x2="198" y2={q1 ? 112 : 94} stroke={q1 ? '#FF9F1C' : '#475569'} strokeWidth="4" />

              <rect x="246" y="114" width="64" height="42" rx="6" fill="#111318" stroke={q2 ? '#38BDF8' : '#2A2F3A'} strokeWidth="2" />
              <text x="278" y="139" textAnchor="middle" fill={q2 ? '#38BDF8' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                BIN B · Q0.2
              </text>
              <line x1="278" y1="86" x2="278" y2={q2 ? 112 : 94} stroke={q2 ? '#38BDF8' : '#475569'} strokeWidth="4" />
            </g>
          )}

          {scene === 'sequence' && (
            <g>
              {[
                { x: 74, label: 'M1 · Q0.0', on: q0, sub: 't = 0 s' },
                { x: 180, label: 'M2 · Q0.1', on: q1, sub: 't = +2 s' },
                { x: 286, label: 'M3 · Q0.2', on: q2, sub: 't = +4 s' },
              ].map((m, idx) => (
                <g key={m.label} transform={`translate(${m.x}, 80)`}>
                  <rect x="-38" y="-36" width="76" height="72" rx="10" fill="#111318" stroke={m.on ? '#38BDF8' : '#2A2F3A'} strokeWidth="2" />
                  <g className={m.on ? 'anim-motor-spin' : undefined}>
                    <circle r="20" stroke={m.on ? '#38BDF8' : '#475569'} strokeWidth="2.5" strokeDasharray="10 6" />
                    <line x1="-13" y1="0" x2="13" y2="0" stroke="#F4F7FB" strokeWidth="2" />
                    <line x1="0" y1="-13" x2="0" y2="13" stroke="#F4F7FB" strokeWidth="2" />
                  </g>
                  <circle r="4" fill={m.on ? '#FF9F1C' : '#7E8594'} />
                  <text x="0" y="54" textAnchor="middle" fill={m.on ? '#F4F7FB' : '#9BA1AE'} fontFamily="JetBrains Mono, monospace" fontSize="10">
                    {m.label}
                  </text>
                  <text x="0" y="68" textAnchor="middle" fill="#7E8594" fontFamily="JetBrains Mono, monospace" fontSize="9">
                    {m.sub}
                  </text>
                  {idx < 2 && (
                    <line
                      x1="40"
                      y1="0"
                      x2="66"
                      y2="0"
                      stroke={m.on ? '#FF9F1C' : '#2A2F3A'}
                      strokeWidth="2.5"
                      strokeDasharray={m.on ? '6 6' : undefined}
                      className={m.on ? 'anim-signal-medium' : undefined}
                    />
                  )}
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>

      {onToggleInput && (
        <div className="flex flex-wrap gap-1.5 border-t border-[#1B1F27] bg-[#0C0E12] px-3 py-2">
          {scene === 'conveyor' && (
            <>
              {toggleBtn('I0.2', 'Prox', i2)}
              {toggleBtn('I0.3', 'Reset', i3)}
            </>
          )}
          {scene === 'tank' && (
            <>
              {toggleBtn('I0.0', 'Low', i0)}
              {toggleBtn('I0.1', 'High', i1)}
              {toggleBtn('I0.2', 'E-Stop', i2)}
            </>
          )}
          {scene === 'bottle' && toggleBtn('I0.2', 'Bottle', i2)}
          {scene === 'sorter' && (
            <>
              {toggleBtn('I0.2', 'Photo', i2)}
              {toggleBtn('I0.3', 'Metal', i3)}
            </>
          )}
          {scene === 'traffic' && toggleBtn('I0.0', 'Enable', i0)}
          {(scene === 'motor' || scene === 'sequence') && (
            <>
              {toggleBtn('I0.0', 'Start', i0)}
              {toggleBtn('I0.1', 'Stop', i1)}
            </>
          )}
        </div>
      )}
    </div>
  );
};
