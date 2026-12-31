import React from 'react';
import type { ModuleDiagramId } from '../data/curriculum';

interface ModuleDiagramProps {
  id: ModuleDiagramId;
  className?: string;
}

export const ModuleDiagram: React.FC<ModuleDiagramProps> = React.memo(({ id, className = '' }) => {
  return (
    <div className={`rounded-xl border border-[#22262F] bg-[#07080A] p-4 ${className}`}>
      <svg viewBox="0 0 600 170" className="h-auto w-full select-none" fill="none" role="img" aria-label={`Technical diagram: ${id}`}>
        {id === 'automation-loop' && (
          <g>
            {[
              { x: 24, title: 'SETPOINT', sub: 'Target (SP)', color: '#9BA1AE' },
              { x: 162, title: 'CONTROLLER', sub: 'PLC / PID', color: '#38BDF8' },
              { x: 300, title: 'ACTUATOR', sub: 'Motor / Valve', color: '#FF9F1C' },
              { x: 438, title: 'PROCESS', sub: 'Plant Output', color: '#F4F7FB' },
            ].map((b) => (
              <g key={b.title}>
                <rect x={b.x} y="30" width="122" height="58" rx="8" fill="#111318" stroke={b.color} strokeWidth="1.6" />
                <text x={b.x + 61} y="55" textAnchor="middle" fill={b.color} fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
                  {b.title}
                </text>
                <text x={b.x + 61} y="73" textAnchor="middle" fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="10">
                  {b.sub}
                </text>
              </g>
            ))}
            <path d="M146 59 H162 M284 59 H300 M422 59 H438" stroke="#38BDF8" strokeWidth="2" />
            <path d="M500 88 V136 H223 V88" stroke="#FF9F1C" strokeWidth="1.8" strokeDasharray="6 6" />
            <rect x="300" y="116" width="122" height="36" rx="6" fill="#111318" stroke="#FF9F1C" strokeWidth="1.4" />
            <text x="361" y="138" textAnchor="middle" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="10">
              SENSOR (FEEDBACK)
            </text>
          </g>
        )}

        {id === 'plc-architecture' && (
          <g>
            <rect x="24" y="24" width="552" height="122" rx="10" fill="#0C0E12" stroke="#22262F" strokeWidth="1.5" />
            {[
              { x: 42, w: 84, t: 'PSU', s: '24 VDC', c: '#FF9F1C' },
              { x: 140, w: 120, t: 'CPU + MEM', s: 'Scan / Logic', c: '#38BDF8' },
              { x: 274, w: 88, t: 'DI CARD', s: 'I0.0 – I0.7', c: '#38BDF8' },
              { x: 376, w: 88, t: 'DO CARD', s: 'Q0.0 – Q0.7', c: '#FF9F1C' },
              { x: 478, w: 80, t: 'AI / AO', s: '4–20 mA', c: '#9BA1AE' },
            ].map((s) => (
              <g key={s.t}>
                <rect x={s.x} y="42" width={s.w} height="76" rx="6" fill="#111318" stroke={s.c} strokeWidth="1.5" />
                <text x={s.x + s.w / 2} y="75" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
                  {s.t}
                </text>
                <text x={s.x + s.w / 2} y="94" textAnchor="middle" fill={s.c} fontFamily="JetBrains Mono, monospace" fontSize="9">
                  {s.s}
                </text>
              </g>
            ))}
            <line x1="42" y1="130" x2="558" y2="130" stroke="#38BDF8" strokeWidth="3" strokeOpacity="0.6" />
            <text x="300" y="142" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
              HIGH-SPEED BACKPLANE BUS
            </text>
          </g>
        )}

        {id === 'plc-scan-cycle' && (
          <g>
            {[
              { x: 28, n: '01', t: 'READ INPUTS', s: 'Snapshot I0.x', c: '#38BDF8' },
              { x: 168, n: '02', t: 'RUN LOGIC', s: 'Top → Bottom', c: '#FF9F1C' },
              { x: 308, n: '03', t: 'WRITE OUTPUTS', s: 'Update Q0.x', c: '#38BDF8' },
              { x: 448, n: '04', t: 'HOUSEKEEPING', s: 'Comms & Diag', c: '#9BA1AE' },
            ].map((p) => (
              <g key={p.n}>
                <rect x={p.x} y="38" width="122" height="72" rx="8" fill="#111318" stroke={p.c} strokeWidth="1.6" />
                <text x={p.x + 61} y="59" textAnchor="middle" fill={p.c} fontFamily="JetBrains Mono, monospace" fontSize="10">
                  STEP {p.n}
                </text>
                <text x={p.x + 61} y="77" textAnchor="middle" fill="#F4F7FB" fontFamily="Space Grotesk, sans-serif" fontSize="12" fontWeight="700">
                  {p.t}
                </text>
                <text x={p.x + 61} y="94" textAnchor="middle" fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="10">
                  {p.s}
                </text>
              </g>
            ))}
            <path d="M150 74 H168 M290 74 H308 M430 74 H448" stroke="#F4F7FB" strokeWidth="2" />
            <path d="M509 110 V142 H89 V110" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="6 6" />
            <text x="300" y="156" textAnchor="middle" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10">
              REPEATS CONTINUOUSLY (TYP. 1–20 MS)
            </text>
          </g>
        )}

        {id === 'ladder-latch' && (
          <g>
            <line x1="60" y1="20" x2="60" y2="150" stroke="#38BDF8" strokeWidth="3.5" />
            <line x1="540" y1="20" x2="540" y2="150" stroke="#7E8594" strokeWidth="3" />
            {/* Main line */}
            <line x1="60" y1="58" x2="540" y2="58" stroke="#38BDF8" strokeWidth="2" />
            {/* Branch */}
            <path d="M120 58 V116 H250 V58" stroke="#38BDF8" strokeWidth="2" />
            {/* Contacts */}
            {[
              { x: 185, y: 58, lbl: 'I0.0 Start', nc: false },
              { x: 185, y: 116, lbl: 'Q0.0 Seal-In', nc: false },
              { x: 340, y: 58, lbl: 'I0.1 Stop', nc: true },
            ].map((c) => (
              <g key={c.lbl} transform={`translate(${c.x}, ${c.y})`}>
                <rect x="-14" y="-12" width="28" height="24" fill="#07080A" />
                <line x1="-8" y1="-12" x2="-8" y2="12" stroke="#38BDF8" strokeWidth="2.5" />
                <line x1="8" y1="-12" x2="8" y2="12" stroke="#38BDF8" strokeWidth="2.5" />
                {c.nc && <line x1="-11" y1="10" x2="11" y2="-10" stroke="#FF9F1C" strokeWidth="2.2" />}
                <text x="0" y="-18" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
                  {c.lbl}
                </text>
              </g>
            ))}
            {/* Coil */}
            <g transform="translate(465, 58)">
              <circle r="15" fill="#111318" stroke="#FF9F1C" strokeWidth="2.5" />
              <text x="0" y="-22" textAnchor="middle" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="10">
                Q0.0 Motor
              </text>
            </g>
            <text x="300" y="150" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10">
              Q0.0 = (I0.0 OR Q0.0) AND NOT I0.1
            </text>
          </g>
        )}

        {id === 'st-structure' && (
          <g>
            <rect x="44" y="18" width="248" height="134" rx="8" fill="#111318" stroke="#22262F" strokeWidth="1.5" />
            <text x="64" y="42" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
              PROGRAM Main
            </text>
            <text x="78" y="64" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10">
              VAR Start AT %IX0.0 : BOOL;
            </text>
            <text x="78" y="80" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10">
              END_VAR
            </text>
            <text x="78" y="104" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
              IF Start THEN Q0_0 := TRUE;
            </text>
            <text x="78" y="120" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
              END_IF;
            </text>
            <text x="64" y="140" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
              END_PROGRAM
            </text>
            <path d="M292 85 H336" stroke="#38BDF8" strokeWidth="2" />
            {[
              { y: 26, t: '1. LEXER / PARSER', s: 'Checks syntax & builds AST', c: '#38BDF8' },
              { y: 69, t: '2. SCAN INTERPRETER', s: 'Deterministic, loop-guarded', c: '#FF9F1C' },
              { y: 112, t: '3. SHARED PLC I/O', s: 'Updates Q0.x, timers & plant', c: '#38BDF8' },
            ].map((b) => (
              <g key={b.t}>
                <rect x="336" y={b.y} width="220" height="34" rx="6" fill="#111318" stroke={b.c} strokeWidth="1.4" />
                <text x="350" y={b.y + 15} fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600">
                  {b.t}
                </text>
                <text x="350" y={b.y + 27} fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="9">
                  {b.s}
                </text>
              </g>
            ))}
          </g>
        )}

        {id === 'hmi-layout' && (
          <g>
            <rect x="90" y="16" width="420" height="138" rx="10" fill="#111318" stroke="#38BDF8" strokeWidth="1.6" />
            <rect x="104" y="28" width="392" height="22" rx="4" fill="#07080A" stroke="#FF9F1C" strokeOpacity="0.6" />
            <text x="116" y="42" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="9">
              ALARM BANNER · 0 CRITICAL · 1 WARNING
            </text>
            <rect x="104" y="58" width="246" height="60" rx="4" fill="#07080A" stroke="#22262F" />
            <text x="227" y="92" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10">
              PROCESS OVERVIEW (ISA-101)
            </text>
            <rect x="358" y="58" width="138" height="60" rx="4" fill="#07080A" stroke="#22262F" />
            <text x="427" y="84" textAnchor="middle" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10">
              FACEPLATE
            </text>
            <text x="427" y="100" textAnchor="middle" fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="9">
              Start / Stop / SP
            </text>
            <rect x="104" y="124" width="392" height="20" rx="4" fill="#07080A" stroke="#22262F" />
            <text x="300" y="137" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="9">
              NAV: OVERVIEW  |  UNIT  |  TRENDS  |  ALARMS  |  DIAGNOSTICS
            </text>
          </g>
        )}

        {id === 'scada-architecture' && (
          <g>
            <rect x="210" y="16" width="180" height="44" rx="8" fill="#111318" stroke="#FF9F1C" strokeWidth="1.6" />
            <text x="300" y="36" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
              SCADA + HISTORIAN
            </text>
            <text x="300" y="50" textAnchor="middle" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="9">
              Central MTU · OPC UA
            </text>
            <path d="M300 60 V86 M110 86 H490 M110 86 V108 M300 86 V108 M490 86 V108" stroke="#38BDF8" strokeWidth="2" />
            {[
              { x: 40, t: 'SITE A · PLC', s: 'Water Plant' },
              { x: 230, t: 'SITE B · RTU', s: 'Booster Pump' },
              { x: 420, t: 'SITE C · PLC', s: 'Storage Tank' },
            ].map((n) => (
              <g key={n.t}>
                <rect x={n.x} y="108" width="140" height="44" rx="8" fill="#111318" stroke="#38BDF8" strokeWidth="1.5" />
                <text x={n.x + 70} y="128" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600">
                  {n.t}
                </text>
                <text x={n.x + 70} y="142" textAnchor="middle" fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="9">
                  {n.s}
                </text>
              </g>
            ))}
          </g>
        )}

        {id === 'industrial-network' && (
          <g>
            <rect x="30" y="54" width="130" height="62" rx="8" fill="#111318" stroke="#FF9F1C" strokeWidth="1.8" />
            <text x="95" y="82" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
              MASTER PLC
            </text>
            <text x="95" y="99" textAnchor="middle" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="9">
              Controller
            </text>
            <line x1="160" y1="85" x2="250" y2="85" stroke="#38BDF8" strokeWidth="2.5" />
            <rect x="250" y="54" width="110" height="62" rx="8" fill="#111318" stroke="#38BDF8" strokeWidth="1.6" />
            <text x="305" y="82" textAnchor="middle" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600">
              SWITCH
            </text>
            <text x="305" y="98" textAnchor="middle" fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="9">
              Managed ETH
            </text>
            <path d="M360 70 H440 M360 85 H440 M360 100 H440" stroke="#38BDF8" strokeWidth="1.8" />
            {[
              { y: 24, t: 'PROFINET · Remote I/O' },
              { y: 69, t: 'Modbus TCP · VFD Drive' },
              { y: 114, t: 'OPC UA · HMI / SCADA' },
            ].map((d) => (
              <g key={d.t}>
                <rect x="440" y={d.y} width="138" height="32" rx="6" fill="#111318" stroke="#22262F" strokeWidth="1.4" />
                <text x="509" y={d.y + 20} textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="9">
                  {d.t}
                </text>
              </g>
            ))}
          </g>
        )}

        {id === 'vfd-drive' && (
          <g>
            {[
              { x: 24, t: 'AC MAINS', s: '400V · 50Hz', c: '#9BA1AE' },
              { x: 162, t: 'RECTIFIER', s: 'AC → DC', c: '#38BDF8' },
              { x: 300, t: 'DC BUS', s: 'Filter Caps', c: '#38BDF8' },
              { x: 438, t: 'INVERTER', s: 'IGBT PWM', c: '#FF9F1C' },
            ].map((b) => (
              <g key={b.t}>
                <rect x={b.x} y="44" width="122" height="68" rx="8" fill="#111318" stroke={b.c} strokeWidth="1.6" />
                <text x={b.x + 61} y="73" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
                  {b.t}
                </text>
                <text x={b.x + 61} y="92" textAnchor="middle" fill={b.c} fontFamily="JetBrains Mono, monospace" fontSize="10">
                  {b.s}
                </text>
              </g>
            ))}
            <path d="M146 78 H162 M284 78 H300 M422 78 H438" stroke="#FF9F1C" strokeWidth="2.5" />
            <text x="300" y="142" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10">
              VARIABLE VOLTAGE &amp; FREQUENCY (CONSTANT V/Hz) → 3-PHASE MOTOR
            </text>
          </g>
        )}
      </svg>
    </div>
  );
});

ModuleDiagram.displayName = 'ModuleDiagram';
