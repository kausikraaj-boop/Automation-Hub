import React from 'react';

interface LogicCoreAnimationProps {
  variant?: 'hero' | 'auth';
}

/**
 * Memoized animated industrial automation & PLC Logic Core visualization.
 * All motion is handled via slow, smooth CSS keyframes on fixed geometry so
 * parent React re-renders never restart, flicker, or jitter the animation.
 *
 * Hero variant demonstrates the full control loop:
 * Sensor detects object -> PLC receives input -> Logic Core processes ->
 * Output activates -> Motor / Conveyor / Actuator operates.
 */
export const LogicCoreAnimation: React.FC<LogicCoreAnimationProps> = React.memo(
  ({ variant = 'hero' }) => {
    if (variant === 'auth') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45" aria-hidden="true">
          <svg
            viewBox="0 0 1200 800"
            className="h-full w-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <defs>
              <radialGradient id="authCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.24" />
                <stop offset="55%" stopColor="#FF9F1C" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#07080A" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Fixed schematic buses */}
            <g stroke="#22262F" strokeWidth="1.5">
              <path d="M0 180 H320 L380 240 H540" />
              <path d="M0 400 H460" />
              <path d="M0 620 H300 L370 550 H520" />
              <path d="M1200 200 H880 L810 270 H670" />
              <path d="M1200 400 H740" />
              <path d="M1200 600 H890 L820 530 H670" />
              <circle cx="320" cy="180" r="4" fill="#111318" />
              <circle cx="300" cy="620" r="4" fill="#111318" />
              <circle cx="880" cy="200" r="4" fill="#111318" />
              <circle cx="890" cy="600" r="4" fill="#111318" />
            </g>

            {/* Slow energized signal pulses along fixed paths */}
            <path
              d="M0 180 H320 L380 240 H540"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="10 54"
              className="anim-signal-slow"
              strokeOpacity="0.7"
            />
            <path
              d="M0 400 H460"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="12 52"
              className="anim-signal-slow"
              strokeOpacity="0.55"
            />
            <path
              d="M740 400 H1200"
              stroke="#FF9F1C"
              strokeWidth="2"
              strokeDasharray="12 52"
              className="anim-signal-slow"
              strokeOpacity="0.75"
            />
            <path
              d="M670 270 H810 L880 200 H1200"
              stroke="#FF9F1C"
              strokeWidth="2"
              strokeDasharray="10 54"
              className="anim-signal-slow"
              strokeOpacity="0.55"
            />

            {/* Centered fixed Logic Core ring */}
            <g transform="translate(600, 400)">
              <circle r="190" fill="url(#authCoreGlow)" className="anim-logic-breathe" />
              <circle r="126" stroke="#22262F" strokeWidth="1.5" />
              <circle
                r="102"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeDasharray="24 64"
                strokeLinecap="round"
                className="anim-logic-ring"
                strokeOpacity="0.7"
              />
              <circle
                r="74"
                stroke="#FF9F1C"
                strokeWidth="1.8"
                strokeDasharray="18 48"
                strokeLinecap="round"
                className="anim-logic-ring-rev"
                strokeOpacity="0.7"
              />
              <rect x="-38" y="-38" width="76" height="76" rx="14" fill="#111318" stroke="#38BDF8" strokeOpacity="0.45" />
            </g>
          </svg>
        </div>
      );
    }

    return (
      <div className="relative overflow-hidden rounded-2xl border border-[#22262F] bg-[#111318]/90 shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#22262F] bg-[#07080A]/70 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#38BDF8]" />
            <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#F4F7FB] sm:text-xs sm:tracking-[0.14em]">
              Automated Cell — Control Loop
            </span>
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.1em] text-[#9BA1AE] sm:text-[11px] sm:tracking-[0.12em]">
            Scan · 50 ms
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <svg
            viewBox="0 0 640 380"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Animated industrial automation loop showing proximity sensor detecting a part, sending input to the PLC logic core, and energizing the actuator, conveyor belt, and electric motor."
            fill="none"
          >
            <defs>
              <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#111318" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="coreSweepGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
              <clipPath id="coreInnerClip">
                <rect x="274" y="64" width="92" height="92" rx="14" />
              </clipPath>
            </defs>

            {/* 1. LEFT CARD: INPUT / SENSOR STAGE */}
            <rect x="18" y="26" width="166" height="168" rx="12" fill="#07080A" stroke="#22262F" strokeWidth="1.5" />
            <text x="34" y="50" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.2">
              01 · INPUT MODULE
            </text>
            {/* Indicator rows */}
            {[
              { y: 74, addr: 'I0.0', label: 'Start', on: true, pulse: false },
              { y: 102, addr: 'I0.1', label: 'Stop', on: false, pulse: false },
              { y: 130, addr: 'I0.2', label: 'Prox Sensor', on: false, pulse: true },
              { y: 158, addr: 'I0.3', label: 'Guard OK', on: true, pulse: false },
            ].map((row) => (
              <g key={row.addr}>
                <rect x="34" y={row.y - 12} width="134" height="22" rx="5" fill="#111318" stroke="#22262F" strokeWidth="1" />
                <circle
                  cx="46"
                  cy={row.y - 1}
                  r="3.5"
                  fill={row.pulse ? '#38BDF8' : row.on ? '#38BDF8' : '#2A2F3A'}
                  className={row.pulse ? 'anim-sensor-detect' : undefined}
                />
                <text x="58" y={row.y + 3} fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
                  {row.addr}
                </text>
                <text x="96" y={row.y + 3} fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="10">
                  {row.label}
                </text>
              </g>
            ))}

            {/* 2. CENTER CARD: FIXED PLC LOGIC CORE (smooth, slow, controlled) */}
            <rect x="218" y="26" width="204" height="168" rx="12" fill="#07080A" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" />
            <text x="236" y="45" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.2">
              02 · PLC LOGIC CORE
            </text>

            {/* Fixed concentric housing + slow controlled glow */}
            <circle cx="320" cy="110" r="58" fill="url(#coreHalo)" className="anim-logic-breathe" />
            <circle cx="320" cy="110" r="54" stroke="#22262F" strokeWidth="1.5" />
            <circle
              cx="320"
              cy="110"
              r="54"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="22 66"
              strokeLinecap="round"
              className="anim-logic-ring"
              strokeOpacity="0.85"
            />
            <rect x="274" y="64" width="92" height="92" rx="14" fill="#111318" stroke="#22262F" strokeWidth="1.5" />

            {/* Soft slow scan sweep inside clipped fixed core */}
            <g clipPath="url(#coreInnerClip)">
              <rect x="274" y="96" width="92" height="28" fill="url(#coreSweepGrad)" className="anim-core-sweep" />
            </g>

            {/* Fixed internal logic ladder nodes with gentle staggered opacity */}
            <line x1="290" y1="86" x2="290" y2="134" stroke="#38BDF8" strokeWidth="1.8" strokeOpacity="0.8" />
            <line x1="350" y1="86" x2="350" y2="134" stroke="#7E8594" strokeWidth="1.8" />
            <line x1="290" y1="100" x2="350" y2="100" stroke="#2A2F3A" strokeWidth="1.6" />
            <line x1="290" y1="120" x2="350" y2="120" stroke="#2A2F3A" strokeWidth="1.6" />
            <circle cx="306" cy="100" r="4" fill="#38BDF8" className="anim-core-node-1" />
            <circle cx="332" cy="100" r="4" fill="#FF9F1C" className="anim-core-node-2" />
            <circle cx="306" cy="120" r="4" fill="#38BDF8" className="anim-core-node-3" />
            <circle cx="332" cy="120" r="4" fill="#FF9F1C" className="anim-core-node-4" />

            <text x="320" y="180" textAnchor="middle" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10">
              CPU · RUN · LD / ST
            </text>

            {/* 3. RIGHT CARD: OUTPUT MODULE */}
            <rect x="456" y="26" width="166" height="168" rx="12" fill="#07080A" stroke="#22262F" strokeWidth="1.5" />
            <text x="472" y="50" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.2">
              03 · OUTPUT MODULE
            </text>
            {[
              { y: 74, addr: 'Q0.0', label: 'Belt Motor', active: true, pulse: false },
              { y: 102, addr: 'Q0.1', label: 'Actuator', active: false, pulse: true },
              { y: 130, addr: 'Q0.2', label: 'Run Lamp', active: true, pulse: false },
              { y: 158, addr: 'Q0.3', label: 'Alarm', active: false, pulse: false },
            ].map((row) => (
              <g key={row.addr}>
                <rect x="472" y={row.y - 12} width="134" height="22" rx="5" fill="#111318" stroke="#22262F" strokeWidth="1" />
                <circle
                  cx="484"
                  cy={row.y - 1}
                  r="3.5"
                  fill={row.pulse ? '#FF9F1C' : row.active ? '#FF9F1C' : '#2A2F3A'}
                  className={row.pulse ? 'anim-sensor-detect' : undefined}
                />
                <text x="496" y={row.y + 3} fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
                  {row.addr}
                </text>
                <text x="534" y={row.y + 3} fill="#9BA1AE" fontFamily="Inter, sans-serif" fontSize="10">
                  {row.label}
                </text>
              </g>
            ))}

            {/* Signal Bus Wires: Input -> Core -> Output */}
            <line x1="184" y1="110" x2="218" y2="110" stroke="#22262F" strokeWidth="3" />
            <line
              x1="184"
              y1="110"
              x2="218"
              y2="110"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeDasharray="8 8"
              className="anim-signal-slow"
            />
            <line x1="422" y1="110" x2="456" y2="110" stroke="#22262F" strokeWidth="3" />
            <line
              x1="422"
              y1="110"
              x2="456"
              y2="110"
              stroke="#FF9F1C"
              strokeWidth="2.2"
              strokeDasharray="8 8"
              className="anim-signal-slow"
            />

            {/* Vertical field wiring down to conveyor */}
            <path d="M100 194 V246 H260" stroke="#22262F" strokeWidth="2" />
            <path
              d="M260 246 H100 V194"
              stroke="#38BDF8"
              strokeWidth="1.8"
              strokeDasharray="8 16"
              className="anim-signal-slow"
            />
            <path d="M538 194 V250" stroke="#22262F" strokeWidth="2" />
            <path
              d="M538 194 V250"
              stroke="#FF9F1C"
              strokeWidth="1.8"
              strokeDasharray="8 16"
              className="anim-signal-slow"
            />

            {/* 4. BOTTOM PANEL: FIELD CONVEYOR, SENSOR, ACTUATOR & 3-PHASE MOTOR */}
            <rect x="18" y="224" width="604" height="134" rx="12" fill="#07080A" stroke="#22262F" strokeWidth="1.5" />
            <text x="34" y="244" fill="#9BA1AE" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.2">
              04 · FIELD PLANT
            </text>

            {/* Proximity Sensor */}
            <rect x="260" y="256" width="24" height="16" rx="3" fill="#111318" stroke="#38BDF8" strokeWidth="1.5" />
            <line x1="272" y1="272" x2="272" y2="306" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 3" className="anim-sensor-detect" />
            <text x="272" y="252" textAnchor="middle" fill="#38BDF8" fontFamily="JetBrains Mono, monospace" fontSize="9">
              I0.2
            </text>

            {/* Pneumatic Actuator */}
            <rect x="304" y="252" width="26" height="24" rx="4" fill="#111318" stroke="#FF9F1C" strokeWidth="1.5" />
            <g className="anim-actuator">
              <rect x="314" y="276" width="6" height="14" fill="#9BA1AE" />
              <rect x="308" y="288" width="18" height="5" rx="1.5" fill="#FF9F1C" />
            </g>
            <text x="317" y="248" textAnchor="middle" fill="#FF9F1C" fontFamily="JetBrains Mono, monospace" fontSize="9">
              Q0.1
            </text>

            {/* Moving Workpiece */}
            <g className="anim-workpiece">
              <rect x="128" y="294" width="38" height="22" rx="4" fill="#FF9F1C" stroke="#F4F7FB" strokeOpacity="0.4" strokeWidth="1" />
              <line x1="136" y1="305" x2="158" y2="305" stroke="#07080A" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Conveyor Belt */}
            <rect x="108" y="316" width="368" height="20" rx="10" fill="#111318" stroke="#2A2F3A" strokeWidth="2" />
            <line
              x1="122"
              y1="326"
              x2="462"
              y2="326"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeDasharray="10 22"
              strokeLinecap="round"
              className="anim-belt-scroll-slow"
            />
            <circle cx="122" cy="326" r="6" fill="#07080A" stroke="#9BA1AE" strokeWidth="1.5" />
            <circle cx="462" cy="326" r="6" fill="#07080A" stroke="#9BA1AE" strokeWidth="1.5" />

            {/* 3-Phase Electric Motor */}
            <g transform="translate(538, 304)">
              <rect x="-34" y="-28" width="68" height="56" rx="10" fill="#111318" stroke="#FF9F1C" strokeWidth="1.8" />
              <g className="anim-motor-spin-slow">
                <circle cx="0" cy="0" r="18" stroke="#38BDF8" strokeWidth="2" strokeDasharray="12 6" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#F4F7FB" strokeWidth="2" strokeLinecap="round" />
                <line x1="0" y1="-12" x2="0" y2="12" stroke="#F4F7FB" strokeWidth="2" strokeLinecap="round" />
              </g>
              <circle cx="0" cy="0" r="4" fill="#FF9F1C" />
            </g>
            <text x="538" y="348" textAnchor="middle" fill="#F4F7FB" fontFamily="JetBrains Mono, monospace" fontSize="10">
              M1 · Q0.0
            </text>
          </svg>
        </div>

        {/* Bottom educational sequence strip */}
        <div className="grid grid-cols-5 border-t border-[#22262F] bg-[#07080A]/60 text-center font-mono text-[9px] uppercase tracking-wider text-[#9BA1AE] sm:text-[10px]">
          <div className="border-r border-[#22262F] px-1 py-2 text-[#38BDF8] sm:px-2 sm:py-2.5">1. Sensor</div>
          <div className="border-r border-[#22262F] px-1 py-2 sm:px-2 sm:py-2.5">2. Input I0.2</div>
          <div className="border-r border-[#22262F] px-1 py-2 text-[#38BDF8] sm:px-2 sm:py-2.5">3. PLC Logic</div>
          <div className="border-r border-[#22262F] px-1 py-2 text-[#FF9F1C] sm:px-2 sm:py-2.5">4. Output Q0.x</div>
          <div className="px-1 py-2 text-[#F4F7FB] sm:px-2 sm:py-2.5">5. Actuate</div>
        </div>
      </div>
    );
  },
);

LogicCoreAnimation.displayName = 'LogicCoreAnimation';
