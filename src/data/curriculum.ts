export type ModuleDiagramId =
  | 'automation-loop'
  | 'plc-architecture'
  | 'plc-scan-cycle'
  | 'ladder-latch'
  | 'st-structure'
  | 'hmi-layout'
  | 'scada-architecture'
  | 'industrial-network'
  | 'vfd-drive';

export interface LessonSection {
  heading: string;
  body: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMin: number;
  summary: string;
  diagramId: ModuleDiagramId;
  sections: LessonSection[];
  example: {
    title: string;
    description: string;
    code?: string;
  };
  keyTakeaways: string[];
  exercise: string;
  tryInIde?: { language: 'ladder' | 'st'; sampleId: string; label: string };
}

export interface LearningModule {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  diagramId: ModuleDiagramId;
  quizId: string;
  lessons: Lesson[];
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'automation-fundamentals',
    number: '01',
    title: 'Automation Fundamentals',
    shortTitle: 'Automation Basics',
    difficulty: 'Beginner',
    description:
      'Build a solid foundation in industrial control loops, field sensors, actuators, relays, contactors, control circuits, and electric motors.',
    diagramId: 'automation-loop',
    quizId: 'quiz-automation-fundamentals',
    lessons: [
      {
        id: 'af-intro',
        title: 'Introduction to Industrial Automation',
        durationMin: 8,
        summary: 'Why factories automate, the automation pyramid, and how fixed, programmable, and flexible automation differ.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: 'What Industrial Automation Solves',
            body: 'Industrial automation uses control systems—such as PLCs, sensors, drives, and supervisory software—to operate machinery with minimal human intervention. It improves repeatability, product quality, worker safety in hazardous zones, and throughput while reducing scrap and energy waste.',
          },
          {
            heading: 'The ISA-95 Automation Pyramid',
            body: 'Modern plants organize technology into five layers: Field Level (sensors & actuators), Control Level (PLCs, DCS, VFDs), Supervisory Level (HMI & SCADA), Planning Level (MES), and Management Level (ERP). Every millisecond counts at the field and control layers.',
          },
        ],
        example: {
          title: 'Bottling Line Coordination',
          description: 'A photoelectric sensor detects each bottle entering a conveyor, a PLC opens a solenoid filling valve for 1.8 seconds, and an HMI tracks bottles per minute for the operator.',
        },
        keyTakeaways: [
          'Automation increases safety, repeatability, and efficiency.',
          'Field devices sense and act; PLCs decide; HMI/SCADA supervise.',
          'Programmable automation lets one line adapt to multiple products.',
        ],
        exercise: 'Identify the sensor, controller, and actuator in an automated parking barrier or an industrial bakery oven.',
      },
      {
        id: 'af-loops',
        title: 'Open-Loop vs. Closed-Loop Control',
        durationMin: 10,
        summary: 'Compare feedforward timing against feedback regulation using error signals and PID control concepts.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: 'Open-Loop Control',
            body: 'In an open-loop system, the controller issues a command without measuring the actual outcome. A timed toaster or a wash-down pump running for 60 seconds regardless of tank level is open-loop: simple and inexpensive, but unable to correct for disturbances.',
          },
          {
            heading: 'Closed-Loop (Feedback) Control',
            body: 'Closed-loop control continuously measures the process variable (PV) with a sensor, compares it to the setpoint (SP), computes the error (e = SP − PV), and adjusts the actuator to drive the error toward zero. Examples include thermostat heating, tank-level control, and PID speed regulation.',
          },
        ],
        example: {
          title: 'Water Tank Hysteresis vs. Timed Fill',
          description: 'Turning a pump on for 30 seconds overflows a half-full tank (open-loop). Using Low and High float switches stops the pump automatically at the exact target level (closed-loop).',
        },
        keyTakeaways: [
          'Open-loop has no feedback path and cannot reject disturbances.',
          'Closed-loop uses Error = Setpoint − Process Variable.',
          'Feedback adds stability, accuracy, and automatic disturbance rejection.',
        ],
        exercise: 'Classify three machines in your lab or home as open-loop or closed-loop and justify why.',
        tryInIde: { language: 'ladder', sampleId: 'ld-water-level', label: 'Try Water-Level Control' },
      },
      {
        id: 'af-sensors-actuators',
        title: 'Sensors & Actuators',
        durationMin: 12,
        summary: 'Discrete vs. analog field instrumentation: inductive, capacitive, photoelectric, limit switches, solenoids, and cylinders.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: 'Industrial Sensors (The Senses)',
            body: 'Inductive proximity sensors detect ferrous and non-ferrous metals without contact. Capacitive sensors detect liquids, plastics, and powders. Photoelectric sensors use light beams (through-beam, retro-reflective, diffuse) for long-range detection. Analog transmitters output 4–20 mA or 0–10 V for pressure, level, flow, and temperature.',
          },
          {
            heading: 'Actuators (The Muscles)',
            body: 'Actuators convert electrical, pneumatic, or hydraulic energy into physical motion. Pneumatic cylinders driven by 5/2 solenoid valves deliver fast linear pushing. Motorized valves regulate flow, and AC/servo motors drive conveyors, mixers, and robotic axes.',
          },
        ],
        example: {
          title: '24 VDC PNP (Sourcing) Sensor',
          description: 'When a metal bracket enters the sensing face, the sensor connects +24 VDC to its output wire, pulling PLC input I0.2 HIGH (logic 1).',
        },
        keyTakeaways: [
          'Inductive = metal only; Capacitive = almost any material; Photoelectric = optical distance.',
          '4–20 mA is favored over 0–10 V because a broken wire reads 0 mA (live-zero fault detection).',
          'Match sensor output polarity (PNP vs. NPN) to the PLC input card.',
        ],
        exercise: 'Choose the right sensor type to count clear glass bottles on a stainless-steel conveyor and explain why an inductive sensor would fail.',
      },
      {
        id: 'af-relays',
        title: 'Relays & Contactors',
        durationMin: 10,
        summary: 'Electromagnetic switching, coil vs. contact isolation, auxiliary contacts, and thermal overload protection.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: 'Electromechanical Relays',
            body: 'A relay uses a low-power 24 VDC coil to create a magnetic field that flips mechanically isolated contacts (NO and NC). Relays let a delicate PLC transistor output safely switch higher-voltage solenoids or isolate noisy inductive loads.',
          },
          {
            heading: 'Contactors & Overload Relays',
            body: 'Contactors are heavy-duty relays built with arc chutes to switch three-phase power loads (such as 400 VAC motors) repeatedly. Paired with a thermal or electronic overload relay, they trip the control circuit if sustained overcurrent threatens motor windings.',
          },
        ],
        example: {
          title: 'Interposing Relay',
          description: 'PLC output Q0.0 energizes a 24 VDC slim relay coil; the relay NO contact closes a 120 VAC circuit to a large brake solenoid.',
        },
        keyTakeaways: [
          'Relays isolate low-voltage control logic from high-voltage loads.',
          'Contactors include arc suppression for heavy inductive switching.',
          'Always wire a thermal overload NC contact in series with the motor contactor coil.',
        ],
        exercise: 'Draw the difference between a Normally Open (NO, 13–14) contact and a Normally Closed (NC, 21–22) contact at rest.',
      },
      {
        id: 'af-control-circuits',
        title: 'Control Circuits & Hardwired Safety',
        durationMin: 11,
        summary: '2-wire vs. 3-wire motor control, seal-in contacts, E-stop wiring, and separating power from control schematics.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: '2-Wire vs. 3-Wire Control',
            body: 'A 2-wire circuit uses a maintained switch; if power drops and returns, the machine restarts immediately (useful for unattended sump pumps, dangerous for saws). A 3-wire circuit uses momentary Start (NO) and Stop (NC) buttons plus an auxiliary seal-in contact—preventing unexpected restart after power loss.',
          },
          {
            heading: 'Fail-Safe Wiring for Stop & E-Stop',
            body: 'Physical Stop and Emergency Stop pushbuttons are always wired Normally Closed (NC). If a wire breaks or loosens, the circuit opens and the machine stops safely instead of ignoring a stop command.',
          },
        ],
        example: {
          title: 'Hardwired Safety Relay',
          description: 'Emergency Stop cuts 24 VDC to safety-relay contacts directly ahead of motor contactors—never rely solely on PLC software for life-safety stops.',
        },
        keyTakeaways: [
          '3-wire control provides low-voltage release against surprise restarts.',
          'Stop and E-Stop buttons are physically wired NC for fail-safe operation.',
          'Critical safety stops must be hardwired independently of standard PLC logic.',
        ],
        exercise: 'Explain what happens in a PLC system if an NC Stop button wire snaps while a conveyor is running.',
      },
      {
        id: 'af-motors',
        title: 'Electric Motors in Industry',
        durationMin: 10,
        summary: 'Three-phase AC induction motors, DC motors, stepper motors, and servo motors—where each excels.',
        diagramId: 'vfd-drive',
        sections: [
          {
            heading: 'Three-Phase AC Induction Motors',
            body: 'Squirrel-cage induction motors are the workhorses of industry—rugged, brushless, and affordable. Synchronous speed is Ns = 120 × f / P (where f is supply frequency in Hz and P is the number of poles). Reversing any two supply phases reverses shaft rotation.',
          },
          {
            heading: 'Precision Motion: Stepper & Servo',
            body: 'Stepper motors move in fixed discrete angular steps without feedback, ideal for light positioning. Servo motors pair permanent-magnet rotors with high-resolution encoders and closed-loop drives for rapid, high-torque, sub-millimeter precision in robotics and CNC.',
          },
        ],
        example: {
          title: '4-Pole Motor at 50 Hz vs. 60 Hz',
          description: 'At 50 Hz, Ns = 120 × 50 / 4 = 1500 RPM (actual ~1450 RPM with slip). At 60 Hz, Ns = 1800 RPM (actual ~1740 RPM).',
        },
        keyTakeaways: [
          'Ns = 120 × f / P determines synchronous speed.',
          'Swap any two phases of a 3-phase motor to reverse direction.',
          'Use servos with encoders when closed-loop torque and position accuracy matter.',
        ],
        exercise: 'Calculate the synchronous speed of a 6-pole induction motor operating on a 60 Hz supply.',
      },
      {
        id: 'af-applications',
        title: 'Basic Industrial Applications',
        durationMin: 8,
        summary: 'How fundamentals combine in conveyors, pumping stations, packaging cells, and batch mixing.',
        diagramId: 'automation-loop',
        sections: [
          {
            heading: 'Discrete vs. Process Manufacturing',
            body: 'Discrete automation handles countable items (cars, circuit boards, bottles) using conveyors, sensors, and pick-and-place actuators. Process automation manages continuous fluids and bulk solids (water treatment, refineries, food mixing) using tanks, pumps, valves, and PID loops.',
          },
          {
            heading: 'Designing Before Wiring',
            body: 'Every reliable project starts with a Functional Design Specification (FDS): define inputs, outputs, normal sequence, interlocks, fault responses, and operator controls before writing a single rung of code.',
          },
        ],
        example: {
          title: 'I/O List First',
          description: 'Documenting I0.0 Start, I0.1 Stop, I0.2 Part Sensor, Q0.0 Belt Motor, Q0.1 Pusher prevents addressing mistakes across wiring and PLC programming.',
        },
        keyTakeaways: [
          'Discrete = countable parts; Process = continuous flow/batch.',
          'Always draft an I/O list and sequence of operations before coding.',
          'Every real-world machine combines safety, sequence, and operator feedback.',
        ],
        exercise: 'Write a 6-row I/O table for an automatic car-wash conveyor bay.',
      },
    ],
  },
  {
    id: 'plc-fundamentals',
    number: '02',
    title: 'PLC Fundamentals',
    shortTitle: 'PLC Fundamentals',
    difficulty: 'Beginner',
    description:
      'Understand PLC hardware architecture, CPU, memory, power supplies, digital and analog I/O modules, and the deterministic scan cycle.',
    diagramId: 'plc-architecture',
    quizId: 'quiz-plc-fundamentals',
    lessons: [
      {
        id: 'plc-what',
        title: 'What Is a PLC?',
        durationMin: 8,
        summary: 'Origins replacing hardwired relay cabinets, ruggedization, and why PLCs remain the backbone of factories.',
        diagramId: 'plc-architecture',
        sections: [
          {
            heading: 'Born to Replace Relay Walls',
            body: 'Before the late 1960s, changing a car assembly sequence required rewiring hundreds of mechanical relays. A Programmable Logic Controller (PLC) is an industrial-grade digital computer engineered to withstand vibration, heat, dust, and electrical noise while running control logic deterministically for decades.',
          },
          {
            heading: 'PLC vs. Standard PC',
            body: 'Unlike a desktop OS that pauses for updates or garbage collection, a PLC uses a real-time operating kernel with a watchdog timer. If a program loop ever hangs, the watchdog faults the CPU and drops outputs to a safe state.',
          },
        ],
        example: {
          title: 'Fast Reconfiguration',
          description: 'Updating a bottle-fill delay from 2.0 s to 2.5 s takes seconds inside a PLC timer preset instead of purchasing and wiring a new hardware timer relay.',
        },
        keyTakeaways: [
          'PLCs replace complex hardwired relay panels with editable software logic.',
          'Engineered for harsh environments and 24/7 deterministic uptime.',
          'Watchdog timers protect machinery if program execution stalls.',
        ],
        exercise: 'List three reasons an automotive plant chooses a PLC over a consumer laptop to run a welding line.',
      },
      {
        id: 'plc-arch',
        title: 'PLC Architecture & Rack Layout',
        durationMin: 10,
        summary: 'How power supply, CPU, backplane bus, I/O modules, and communication processors interconnect.',
        diagramId: 'plc-architecture',
        sections: [
          {
            heading: 'Backplane Communication',
            body: 'Modular PLCs mount on a DIN rail or slotted rack linked by a high-speed backplane bus. The CPU polls every attached I/O card over this bus during each scan cycle.',
          },
          {
            heading: 'Distributed / Remote I/O',
            body: 'In large facilities, running hundreds of sensor wires back to one cabinet is costly. Instead, remote I/O islands sit near machines and talk to the central PLC over PROFINET, EtherNet/IP, or Modbus TCP.',
          },
        ],
        example: {
          title: 'Typical Compact Rack',
          description: 'Slot 1: 24 VDC PSU → Slot 2: CPU + Ethernet → Slot 3: 16× DI → Slot 4: 16× DO → Slot 5: 4× AI.',
        },
        keyTakeaways: [
          'The backplane distributes power and I/O data between slots.',
          'Remote I/O reduces long copper wiring runs on large factory floors.',
          'Optical isolation protects the CPU from field voltage spikes.',
        ],
        exercise: 'Sketch a PLC rack with enough slots for 12 switches, 8 solenoids, and 2 pressure transmitters.',
      },
      {
        id: 'plc-cpu-mem',
        title: 'CPU, Memory & Power Supply',
        durationMin: 10,
        summary: 'Inside the processor: program memory, data/image tables, retentive memory, and 24 VDC power budgeting.',
        diagramId: 'plc-architecture',
        sections: [
          {
            heading: 'CPU & Operating Modes',
            body: 'The CPU executes user logic, updates timers/counters, handles communications, and performs self-diagnostics. Standard modes are STOP (outputs de-energized, logic idle), RUN (cyclic execution), and FAULT/ERROR (halted on critical error).',
          },
          {
            heading: 'Memory Regions',
            body: 'PLC memory separates: (1) System/Firmware ROM, (2) User Program Memory (Flash/RAM), (3) Process Image Input/Output Tables (I and Q), and (4) Bit/Data Memory (M bits, timers T, counters C, variables). Retentive memory preserves batch counts across power outages.',
          },
        ],
        example: {
          title: 'Retentive Counter',
          description: 'Storing today’s production count in retentive memory guarantees a brief power flicker does not reset a 4,200-unit shift total back to zero.',
        },
        keyTakeaways: [
          'Process image tables freeze I/O snapshots during each logic scan.',
          'Retentive memory survives power cycles; non-retentive resets to 0.',
          'Always size the 24 VDC power supply with 25–30% spare headroom.',
        ],
        exercise: 'Why should an emergency start latch be non-retentive while a shift production counter is retentive?',
      },
      {
        id: 'plc-io',
        title: 'Digital & Analog I/O',
        durationMin: 11,
        summary: 'Discrete 0/1 addressing (I0.0, Q0.0), relay vs. transistor outputs, ADC resolution, and analog scaling.',
        diagramId: 'plc-architecture',
        sections: [
          {
            heading: 'Digital I/O & Byte.Bit Addressing',
            body: 'Digital signals carry two states: OFF (0, ~0 V) and ON (1, ~24 VDC). IEC-style addressing groups bits into bytes: I0.0 is Input byte 0, bit 0; Q0.3 is Output byte 0, bit 3. Transistor outputs switch fast for DC loads; relay outputs handle AC or DC at higher current.',
          },
          {
            heading: 'Analog I/O & Scaling',
            body: 'Analog input cards convert 4–20 mA or 0–10 V into raw integers (e.g., 0–27648 on 16-bit cards) via an ADC. In software, we normalize and scale that raw count into engineering units such as 0.0–10.0 bar or 0–100 °C.',
          },
        ],
        example: {
          title: 'Linear Scaling Formula',
          description: 'If raw IW0 ranges 0..1000 for a 0..100% tank sensor, IW0 = 500 scales to 50.0% level.',
          code: 'LevelPct := (INT_TO_REAL(RawIW0) / 1000.0) * 100.0;',
        },
        keyTakeaways: [
          'Byte.Bit addressing organizes I/O cleanly (e.g., %IX0.0 = I0.0).',
          'Optocouplers on DI cards shield the processor from field noise.',
          'Analog inputs require scaling from raw ADC counts to engineering units.',
        ],
        exercise: 'A 4–20 mA sensor reads 0–100 °C. What temperature corresponds to 12 mA?',
      },
      {
        id: 'plc-scan',
        title: 'The PLC Scan Cycle',
        durationMin: 12,
        summary: 'Input Scan → Program Execution → Output Update → Housekeeping: why determinism and last-rung-wins matter.',
        diagramId: 'plc-scan-cycle',
        sections: [
          {
            heading: 'Four Repeating Phases',
            body: '1) Input Scan: copy physical inputs into the Process Image Input table. 2) Program Execution: evaluate user logic strictly top-to-bottom, left-to-right. 3) Output Update: write the Process Image Output table to physical terminals. 4) Housekeeping: handle diagnostics, comms, and timer ticks.',
          },
          {
            heading: 'Why Order Matters (Double-Coil Trap)',
            body: 'Because the scan runs top-to-bottom, writing two standard OUT coils to Q0.0 on different rungs means the LAST rung overwrites the first before outputs ever update. Always drive each output coil in exactly one place (use parallel branches or SET/RST instead).',
          },
        ],
        example: {
          title: 'Typical Scan Time',
          description: 'Most industrial PLCs finish a full scan in 1–20 ms. In our virtual PLC simulator, each scan runs deterministically at 50 ms steps (or one scan at a time with Step Scan).',
        },
        keyTakeaways: [
          'Read Inputs → Run Logic → Write Outputs → Diagnostics.',
          'Inputs are read once per scan so logic sees a consistent snapshot.',
          'Avoid duplicate standard ( ) coils targeting the same Q address.',
        ],
        exercise: 'If a part triggers a sensor for only 2 ms while your PLC scan time is 10 ms, what can happen? How do engineers solve it?',
      },
      {
        id: 'plc-principles',
        title: 'Operating Principles & IEC 61131-3',
        durationMin: 9,
        summary: 'Standard PLC programming languages: LD, ST, FBD, SFC, and picking the right tool for each task.',
        diagramId: 'plc-scan-cycle',
        sections: [
          {
            heading: 'IEC 61131-3 Standard Languages',
            body: 'The IEC 61131-3 standard defines portable PLC languages: Ladder Diagram (LD) for relay-style boolean interlocks, Structured Text (ST) for math, state machines, and loops, Function Block Diagram (FBD) for signal flow, and Sequential Function Chart (SFC) for step-transition recipes.',
          },
          {
            heading: 'Combining LD and ST',
            body: 'Professional engineers use both in the same project: Ladder Logic for maintenance-friendly motor interlocks, and Structured Text for scaling, sorting, recipes, and CASE state machines.',
          },
        ],
        example: {
          title: 'Same Engine, Two Views',
          description: 'In AUTOMATION HUB, both the Ladder Logic IDE and Structured Text IDE run against the exact same shared virtual PLC memory and virtual plant devices.',
        },
        keyTakeaways: [
          'LD shines for boolean interlocks and electrician troubleshooting.',
          'ST shines for state machines, loops, math, and complex data handling.',
          'IEC 61131-3 enforces strong typing and deterministic execution.',
        ],
        exercise: 'Which language—LD or ST—would you pick for a 10-step traffic state machine with cycle timing math?',
      },
      {
        id: 'plc-types',
        title: 'Types of PLCs & Applications',
        durationMin: 8,
        summary: 'Nano/compact brick PLCs, modular rack PLCs, safety PLCs, and soft PLCs across real industries.',
        diagramId: 'plc-architecture',
        sections: [
          {
            heading: 'Compact vs. Modular PLCs',
            body: 'Compact (fixed/brick) PLCs bundle PSU, CPU, and fixed I/O in one affordable housing for standalone machines (up to ~64 I/O). Modular PLCs snap expansion modules onto a rack to scale to thousands of I/O points across full production lines.',
          },
          {
            heading: 'Safety & Redundant PLCs',
            body: 'Safety PLCs (SIL 3 / PLe) use dual redundant processors checking each other on every scan for presses and robot cells. Hot-standby redundant PLCs keep power plants and pipelines running seamlessly if one CPU fails.',
          },
        ],
        example: {
          title: 'Selecting a PLC',
          description: 'A small conveyor packaging cell needs 14 DI / 10 DO (compact PLC). A municipal water plant needs 600 I/O + hot-standby failover (modular redundant PLC).',
        },
        keyTakeaways: [
          'Compact PLCs suit cost-sensitive standalone machines.',
          'Modular PLCs scale I/O, communications, and specialty cards.',
          'Safety PLCs handle certified emergency and guarding functions.',
        ],
        exercise: 'Recommend a PLC class for a single automatic gate vs. a 12-station bottling facility.',
      },
    ],
  },
  {
    id: 'ladder-logic',
    number: '03',
    title: 'Ladder Logic Programming',
    shortTitle: 'Ladder Logic',
    difficulty: 'Beginner',
    description:
      'Master graphical Ladder Diagram (LD) programming: contacts, coils, series/parallel logic, latching, timers, counters, interlocking, and motor control.',
    diagramId: 'ladder-latch',
    quizId: 'quiz-ladder-logic',
    lessons: [
      {
        id: 'ld-intro',
        title: 'Introduction to Ladder Diagram',
        durationMin: 8,
        summary: 'Power rails, horizontal rungs, left-to-right virtual power flow, and reading logic like an electrical schematic.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Rails and Rungs',
            body: 'Ladder Logic resembles a vertical ladder. The left vertical line is the energized hot rail; the right vertical line is the neutral return rail. Each horizontal rung holds input conditions on the left and output instructions on the right.',
          },
          {
            heading: 'Virtual Power Flow',
            body: 'If an unbroken path of TRUE instructions connects the left rail to a coil, the coil energizes. In AUTOMATION HUB, energized paths light up in Signal Cyan so you can trace live logic at a glance.',
          },
        ],
        example: {
          title: 'Minimal Rung',
          description: '|---[ I0.0 ]---( Q0.0 )---| energizes Q0.0 whenever input I0.0 is TRUE.',
        },
        keyTakeaways: [
          'Rungs execute sequentially from top to bottom.',
          'Power flows strictly left-to-right from the hot rail to the coil.',
          'Clean comments above every rung make maintenance effortless.',
        ],
        exercise: 'Open the Ladder Logic IDE and run the Start / Stop Motor Control example while toggling I0.0 and I0.1.',
        tryInIde: { language: 'ladder', sampleId: 'ld-start-stop', label: 'Open Start/Stop in IDE' },
      },
      {
        id: 'ld-contacts',
        title: 'NO & NC Contacts',
        durationMin: 10,
        summary: 'Normally Open (—| |—) and Normally Closed (—|/|—) instructions—and the difference between software instruction and field switch.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Normally Open Contact (NO / XIC)',
            body: 'Written —| |—, a Normally Open contact evaluates TRUE when the referenced bit in PLC memory is 1 (ON). It can inspect inputs (I0.0), outputs (Q0.0), internal memory (M0.0), timer done bits (T0.Q), or counter done bits (C0.Q).',
          },
          {
            heading: 'Normally Closed Contact (NC / XIO)',
            body: 'Written —|/|—, a Normally Closed contact evaluates TRUE when the referenced bit is 0 (OFF). Think of it as a logical NOT operator on that bit.',
          },
        ],
        example: {
          title: 'Reading Any Bit Type',
          description: 'An NC contact addressed to T_RED.Q passes power while the red timer is still running and opens the instant T_RED finishes.',
        },
        keyTakeaways: [
          'NO passes power when bit = 1; NC passes power when bit = 0.',
          'Contacts can reference I, Q, M, T.Q, and C.Q addresses.',
          'In real wiring, match instruction polarity to whether the physical switch is NO or NC.',
        ],
        exercise: 'In the Ladder IDE, place an NC contact on I0.0 driving Q0.0 and confirm Q0.0 is ON when I0.0 is OFF.',
      },
      {
        id: 'ld-coils',
        title: 'Output, SET & RST Coils',
        durationMin: 10,
        summary: 'Standard non-retentive coils ( ) versus latching SET (S) and unlatching RESET (R) coils.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Standard Output Coil ( )',
            body: 'An Output coil copies the rung result directly into a Q or M bit on every scan: TRUE turns the bit ON, FALSE turns it OFF.',
          },
          {
            heading: 'SET (S) and RESET (R) Coils',
            body: 'A SET coil writes 1 when energized and leaves the bit untouched when de-energized. A RESET coil writes 0 when energized. Always pair every SET with a clearly documented RESET on a nearby rung.',
          },
        ],
        example: {
          title: 'Alarm Latch with Acknowledge',
          description: 'Rung 1: [Fault I0.2] → (S M0.0). Rung 2: [Ack PB I0.3] → (R M0.0). The alarm stays visible until an operator acknowledges it.',
        },
        keyTakeaways: [
          '( ) writes both 1 and 0 every scan.',
          '(S) latches 1; (R) clears back to 0.',
          'Always verify SET/RST pairs reset cleanly after an emergency stop.',
        ],
        exercise: 'Build a SET/RST motor control using I0.0 to SET Q0.0 and I0.1 to RST Q0.0.',
      },
      {
        id: 'ld-series-parallel',
        title: 'Series & Parallel Logic (AND / OR)',
        durationMin: 10,
        summary: 'Translating boolean AND, OR, NAND, and NOR equations into series contacts and parallel OR branches.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Series = Logical AND',
            body: 'Placing contacts side-by-side on the same path requires EVERY contact to be TRUE for power to pass. Two-hand safety presses and start+overload permissives use series AND logic.',
          },
          {
            heading: 'Parallel Branch = Logical OR',
            body: 'Splitting a rung into two parallel paths allows power to pass if ANY path is TRUE. Multiple start stations and seal-in holding contacts use parallel OR branches.',
          },
        ],
        example: {
          title: 'Combined AND + OR',
          description: 'Q0.0 = (I0.0 OR I0.1) AND NOT I0.2: two Start buttons in parallel, followed by one Stop NC contact in series.',
        },
        keyTakeaways: [
          'Series contacts implement AND.',
          'Parallel branches implement OR.',
          'You can mix branches and series elements freely on the same rung.',
        ],
        exercise: 'Complete the "Two-Hand Safety Press" challenge inside the Ladder Logic IDE.',
      },
      {
        id: 'ld-latching',
        title: 'Latching (Seal-In) Circuits',
        durationMin: 11,
        summary: 'Holding a motor energized after a momentary Start button is released, and choosing Stop-dominant priority.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'How Seal-In Works',
            body: 'Place an NO contact referencing the output coil (Q0.0) in parallel with the Start button (I0.0). The moment Start energizes Q0.0, the parallel Q0.0 contact closes and feeds power around the Start button even after it is released.',
          },
          {
            heading: 'Stop-Dominant Priority',
            body: 'Placing NC Stop (I0.1) in series AFTER the parallel branch ensures that if someone holds Start and Stop at the same time, Stop wins and the motor turns OFF.',
          },
        ],
        example: {
          title: 'Standard 3-Wire Seal-In',
          description: '(I0.0 OR Q0.0) in series with NC I0.1 and NC I0.2 driving (Q0.0).',
        },
        keyTakeaways: [
          'A seal-in contact feeds the coil state back in parallel with Start.',
          'Stop-dominant wiring keeps machines safe when both buttons are pressed.',
          'Seal-in uses a single output coil—no duplicate-coil bugs.',
        ],
        exercise: 'Open the Motor Latching Circuit sample and pass the Seal-In Motor Latch challenge.',
        tryInIde: { language: 'ladder', sampleId: 'ld-motor-latch', label: 'Open Motor Latch in IDE' },
      },
      {
        id: 'ld-timers-counters',
        title: 'Timers & Counters (TON, TOF, CTU, CTD)',
        durationMin: 14,
        summary: 'Controlling time delays and counting discrete events with IEC timer and counter blocks.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'TON & TOF Timers',
            body: 'TON (On-Delay) counts elapsed time ET while its input is TRUE and turns Q TRUE once ET reaches preset PT; dropping the input resets ET to 0. TOF (Off-Delay) turns Q TRUE immediately and keeps it TRUE for PT ms after the input drops—ideal for cooling-fan run-on.',
          },
          {
            heading: 'CTU & CTD Counters',
            body: 'CTU (Count Up) increments CV by 1 on every rising edge (0→1 transition) and sets Q TRUE when CV ≥ PV. CTD (Count Down) decrements from PV toward 0 and sets Q TRUE when CV ≤ 0. Both support a dedicated Reset/Load bit.',
          },
        ],
        example: {
          title: 'Batch Counter',
          description: 'C_BATCH counts 5 pulses on proximity sensor I0.2; when CV reaches 5, C_BATCH.Q stops the conveyor until Reset I0.3 is pressed.',
        },
        keyTakeaways: [
          'TON delays turn-ON; TOF delays turn-OFF.',
          'Counters trigger on rising edges—holding a sensor ON counts only once.',
          'Always provide a Reset input for counters.',
        ],
        exercise: 'Run the Traffic Light Control sample and watch T_RED, T_GRN, and T_YEL advance in the watch table.',
        tryInIde: { language: 'ladder', sampleId: 'ld-traffic-light', label: 'Open Traffic Light in IDE' },
      },
      {
        id: 'ld-interlocking',
        title: 'Interlocking & Protection Logic',
        durationMin: 10,
        summary: 'Preventing conflicting actuators—such as Forward and Reverse contactors—from energizing simultaneously.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Mutual Software Interlocking',
            body: 'In a Forward/Reverse motor starter, energizing both contactors creates a direct phase-to-phase short circuit. Place an NC contact of Reverse (Q0.1) inside the Forward rung, and an NC contact of Forward (Q0.0) inside the Reverse rung.',
          },
          {
            heading: 'Layering Mechanical + Electrical + Software',
            body: 'Never depend on PLC interlocks alone for high-power contactors. Industrial starters add mechanical interlock pins and hardwired NC auxiliary contacts as backup.',
          },
        ],
        example: {
          title: 'Permissive Interlocks',
          description: 'A heating element rung includes NC Low-Level and NO Flow-Switch so the heater can never run dry.',
        },
        keyTakeaways: [
          'Interlocks forbid unsafe or conflicting states.',
          'Cross-couple NC contacts of opposing outputs in software.',
          'Pair PLC interlocks with mechanical and electrical interlocks on real panels.',
        ],
        exercise: 'Add a third-rung safety interlock to prevent Pump Q0.0 from running while Drain Valve I0.3 is open.',
      },
      {
        id: 'ld-motor-control',
        title: 'Sequential Motor Control & Exercises',
        durationMin: 12,
        summary: 'Staggered multi-motor starting to prevent voltage dips, cascade shutdowns, and hands-on practice.',
        diagramId: 'ladder-latch',
        sections: [
          {
            heading: 'Why Sequence Motors?',
            body: 'Starting three large induction motors at the exact same instant draws 6–8× locked-rotor inrush current simultaneously, risking breaker trips and material pile-ups on downstream conveyors. Cascading TON timers spaces starts by several seconds.',
          },
          {
            heading: 'Upstream vs. Downstream Order',
            body: 'On material-handling belts, start the DISCHARGE belt first and the FEED belt last so product never dumps onto a stopped belt. Stop in the reverse order (or halt all immediately on fault).',
          },
        ],
        example: {
          title: '3-Motor Staggered Start',
          description: 'M1 starts on Start PB; T_M2 waits 2 s to start M2; T_M3 waits 2 s to start M3. Pressing Stop drops all three.',
        },
        keyTakeaways: [
          'Staggered starts limit electrical inrush current.',
          'Start discharge equipment before feed equipment.',
          'Test both normal stop and fault scenarios in simulation.',
        ],
        exercise: 'Load Sequential Motor Operation and change the delay between M2 and M3 from 2000 ms to 3500 ms.',
        tryInIde: { language: 'ladder', sampleId: 'ld-sequential-motors', label: 'Open Sequential Motors' },
      },
    ],
  },
  {
    id: 'structured-text',
    number: '04',
    title: 'Structured Text Programming',
    shortTitle: 'Structured Text',
    difficulty: 'Intermediate',
    description:
      'Write clean IEC 61131-3 Structured Text (ST): variables, data types, operators, IF/ELSE, CASE, bounded loops, timers, counters, and functions.',
    diagramId: 'st-structure',
    quizId: 'quiz-structured-text',
    lessons: [
      {
        id: 'st-intro',
        title: 'Introduction to Structured Text',
        durationMin: 8,
        summary: 'High-level Pascal-like IEC 61131-3 syntax, program blocks, semicolons, comments, and when to prefer ST.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Why Structured Text?',
            body: 'Structured Text (ST) reads like Pascal or Ada, tailored for deterministic PLC execution. Calculations, state machines, loops, and scaling formulas that require 25 rungs of Ladder Logic often take 8 crisp lines of ST.',
          },
          {
            heading: 'Program Anatomy & Comments',
            body: 'An ST program begins with PROGRAM Name, declares variables inside VAR ... END_VAR, runs statements terminated by semicolons (;), and ends with END_PROGRAM. Keywords are case-insensitive; comments use // or (* ... *).',
          },
        ],
        example: {
          title: 'First ST Program',
          description: 'Minimal motor control bound to %IX0.0 and %QX0.0.',
          code: `PROGRAM HelloPlc\n  VAR\n    Start AT %IX0.0 : BOOL;\n    Motor AT %QX0.0 : BOOL;\n  END_VAR\n  Motor := Start;\nEND_PROGRAM`,
        },
        keyTakeaways: [
          'Every statement in ST ends with a semicolon (;).',
          'Use := for assignment and = for equality comparisons.',
          'Comments use // single-line or (* block *).',
        ],
        exercise: 'Open the Structured Text IDE, run Start/Stop Motor Control, and observe the live variable watch table.',
        tryInIde: { language: 'st', sampleId: 'st-start-stop', label: 'Open ST Start/Stop' },
      },
      {
        id: 'st-vars',
        title: 'Variables, Data Types & I/O Mapping',
        durationMin: 11,
        summary: 'BOOL, INT, DINT, REAL, TIME literals, initialization, and mapping variables to %IX/%QX/%MX addresses.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Core Scalar Types',
            body: 'BOOL stores TRUE or FALSE. INT stores signed 16-bit integers; DINT stores 32-bit integers. REAL stores floating-point decimals for engineering scaling. TIME stores durations using literals such as T#500ms, T#2s, or T#1.5s.',
          },
          {
            heading: 'Binding Hardware Addresses with AT',
            body: 'Using AT %IX0.0 or AT %QX0.0 separates readable engineering names from raw wiring terminals. If a technician later moves the motor to Q0.4, you update one line in VAR instead of searching the entire program.',
          },
        ],
        example: {
          title: 'Typed Declarations',
          description: 'Variables retain their values from one scan to the next unless overwritten.',
          code: `VAR\n  Pump  AT %QX0.0 : BOOL := FALSE;\n  Count : INT := 0;\n  Ratio : REAL := 1.25;\n  Delay : TIME := T#2s;\nEND_VAR`,
        },
        keyTakeaways: [
          'Strong typing prevents accidental unit and logic bugs.',
          'Use AT %IX/%QX/%MX to decouple symbolic names from terminal numbers.',
          'Program VARs persist across scan cycles.',
        ],
        exercise: 'Declare a REAL variable TempC initialized to 22.5 and inspect it in the ST watch table.',
      },
      {
        id: 'st-ops',
        title: 'Boolean, Comparison & Math Operators',
        durationMin: 10,
        summary: 'Precedence rules for NOT, AND, XOR, OR, =, <>, <, <=, >, >=, +, -, *, /, and MOD.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Logical Expressions',
            body: 'ST lets you write entire ladder rungs in a single readable boolean equation. Parentheses clarify intent and eliminate precedence mistakes: Motor := (Start OR Motor) AND NOT Stop;',
          },
          {
            heading: 'Comparisons & Arithmetic',
            body: 'Use = for equal and <> for not equal (never != or ==). MOD computes integer remainder—handy for cycling state numbers such as State := (State + 1) MOD 3.',
          },
        ],
        example: {
          title: 'Seal-In in One Line',
          description: 'Equivalent to a full 3-wire ladder rung.',
          code: 'MotorRun := (StartPB OR MotorRun) AND NOT StopPB AND NOT EStop;',
        },
        keyTakeaways: [
          'Assignment is :=, equality is =, inequality is <>.',
          'Wrap compound boolean conditions in explicit parentheses.',
          'Guard every division against a zero denominator.',
        ],
        exercise: 'Rewrite the Forward/Reverse interlock as two single-line boolean assignments.',
        tryInIde: { language: 'st', sampleId: 'st-motor-latch', label: 'Open ST Motor Latch' },
      },
      {
        id: 'st-if',
        title: 'IF / ELSIF / ELSE Statements',
        durationMin: 10,
        summary: 'Conditional branching, hysteresis control, and remembering to assign outputs in every branch when needed.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Syntax & Evaluation Order',
            body: 'IF evaluates conditions from top to bottom and executes only the FIRST matching branch. Every IF must close with END_IF; (including the trailing semicolon).',
          },
          {
            heading: 'Intentional vs. Accidental Latching',
            body: 'If you write IF Low THEN Pump := TRUE; END_IF; without an ELSE, Pump stays TRUE after Low turns FALSE—that acts like a latch! Use an explicit ELSE whenever an output should immediately drop out.',
          },
        ],
        example: {
          title: 'Tank Hysteresis',
          description: 'Uses an ELSIF chain to leave Pump unchanged inside the deadband between Low and High.',
          code: `IF EStop THEN\n  Pump := FALSE;\nELSIF LowSw THEN\n  Pump := TRUE;\nELSIF HighSw THEN\n  Pump := FALSE;\nEND_IF;`,
        },
        keyTakeaways: [
          'Only the first TRUE branch runs in an IF/ELSIF/ELSE chain.',
          'Omitting ELSE holds a variable’s previous scan value (latch behavior).',
          'Always end with END_IF;.',
        ],
        exercise: 'Complete the "Tank Hysteresis Controller" challenge in the Structured Text IDE.',
        tryInIde: { language: 'st', sampleId: 'st-water-level', label: 'Open ST Water Level' },
      },
      {
        id: 'st-case',
        title: 'CASE Statements & State Machines',
        durationMin: 12,
        summary: 'Structuring sequential machines cleanly with integer states, ranges, and default ELSE recovery.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Why Finite-State Machines?',
            body: 'Instead of juggling dozens of interlocking boolean flags, assign an integer State variable (0 = IDLE, 10 = FILL, 20 = CAP, 30 = EJECT). Exactly one state runs per scan, making debugging transparent.',
          },
          {
            heading: 'CASE Syntax',
            body: 'Match individual integers (0:), comma lists (1, 2:), or ranges (10..19:). Always include an ELSE branch to recover safely back to State := 0 if an unexpected value occurs.',
          },
        ],
        example: {
          title: 'Traffic Light Phases',
          description: 'Each state sets its lamps and duration; a single TON advances State := (State + 1) MOD 3.',
          code: `CASE State OF\n  0: Red := TRUE; Yellow := FALSE; Green := FALSE;\n  1: Red := FALSE; Yellow := FALSE; Green := TRUE;\n  2: Red := FALSE; Yellow := TRUE; Green := FALSE;\nELSE\n  State := 0;\nEND_CASE;`,
        },
        keyTakeaways: [
          'CASE produces self-documenting, maintainable state machines.',
          'Always include an ELSE fallback state.',
          'Wait transitions use timers/sensors—never blocking loops.',
        ],
        exercise: 'Run the ST Traffic Light State Machine and add a 4th phase or change Green duration to T#4s.',
        tryInIde: { language: 'st', sampleId: 'st-traffic-light', label: 'Open ST Traffic Light' },
      },
      {
        id: 'st-loops',
        title: 'FOR & WHILE Loops (Safe Scan Rules)',
        durationMin: 11,
        summary: 'Bounded iteration inside a PLC scan, and why you must never write a blocking wait loop in a PLC.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'FOR and WHILE Syntax',
            body: 'Use FOR i := 1 TO 10 BY 1 DO ... END_FOR; for fixed counts, and WHILE cond DO ... END_WHILE; when stopping depends on a calculated condition. EXIT breaks out early.',
          },
          {
            heading: 'Never Block the Scan Cycle',
            body: 'Because inputs only update between scans, writing WHILE NOT Sensor DO END_WHILE; hangs forever! Our simulator enforces a 10,000-iteration safety guard and reports an error cleanly, just like a real PLC watchdog.',
          },
        ],
        example: {
          title: 'Summing Inside One Scan',
          description: 'Computes 1 + 2 + 3 + 4 = 10 cleanly inside a single scan.',
          code: `Total := 0;\nFOR i := 1 TO 4 DO\n  Total := Total + i;\nEND_FOR;`,
        },
        keyTakeaways: [
          'Use loops only for bounded calculations, never waiting for field inputs.',
          'Reset accumulators before a FOR loop if recalculating every scan.',
          'Watchdog guards halt runaway WHILE loops safely.',
        ],
        exercise: 'Write a FOR loop that sums even numbers from 2 to 10 using BY 2.',
      },
      {
        id: 'st-timers-counters',
        title: 'Timers & Counters in ST',
        durationMin: 12,
        summary: 'Declaring TON/TOF/CTU/CTD instances in VAR, passing named inputs, and calling them unconditionally every scan.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'Instantiating Function Blocks',
            body: 'Declare each timer or counter as a named instance inside VAR (e.g., PhaseT : TON; Batch : CTU;). Invoke it with named parameters: PhaseT(IN := Enable, PT := T#2s); and inspect PhaseT.Q or PhaseT.ET.',
          },
          {
            heading: 'Call Timers Every Scan',
            body: 'Avoid hiding a TON call solely inside an IF branch—if the IF becomes FALSE, the timer stops updating and may stay frozen! Instead, call the timer unconditionally with the condition wired into IN :=.',
          },
        ],
        example: {
          title: 'Part Counter in ST',
          description: 'Reads rising edges on Sensor and resets on ResetBtn.',
          code: `Counter(CU := Sensor, R := ResetBtn, PV := 5);\nParts := Counter.CV;\nBatchEnd := Counter.Q;`,
        },
        keyTakeaways: [
          'Each timer/counter instance holds its own state across scans.',
          'Always call timers unconditionally with IN := driving reset/run.',
          'Read .Q, .ET (timers), and .CV (counters) after calling the block.',
        ],
        exercise: 'Complete the "Three-Part Pack Counter" challenge in the ST IDE.',
        tryInIde: { language: 'st', sampleId: 'st-conveyor', label: 'Open ST Conveyor' },
      },
      {
        id: 'st-functions',
        title: 'Functions & Function Blocks',
        durationMin: 12,
        summary: 'Modularizing reusable code with stateless FUNCTIONs, stateful FUNCTION_BLOCKs, and built-in math helpers.',
        diagramId: 'st-structure',
        sections: [
          {
            heading: 'FUNCTION vs. FUNCTION_BLOCK',
            body: 'A FUNCTION is stateless: given the same inputs, it always returns the same value (e.g., CelsiusToFahrenheit or linear scaling). Assign the return value to the function’s own name. A FUNCTION_BLOCK retains internal memory across scans (like TON or a custom motor controller).',
          },
          {
            heading: 'Built-In Helpers',
            body: 'AUTOMATION HUB includes standard helpers: ABS, MIN, MAX, SEL(G, IN0, IN1), LIMIT(MN, IN, MX), INT_TO_REAL, REAL_TO_INT, and TIME_TO_INT.',
          },
        ],
        example: {
          title: 'Reusable Scaling Function',
          description: 'Converts a 0–1000 raw input into clamped 0–100 percentage.',
          code: `FUNCTION ScalePct : REAL\n  VAR_INPUT Raw : REAL; END_VAR\n  ScalePct := LIMIT(0.0, Raw / 10.0, 100.0);\nEND_FUNCTION`,
        },
        keyTakeaways: [
          'FUNCTION = stateless, returns one value assigned to its name.',
          'FUNCTION_BLOCK = stateful, instantiated in VAR.',
          'Modular blocks reduce copy-paste bugs across multi-motor plants.',
        ],
        exercise: 'Write a FUNCTION that converts Hz (0..60) into synchronous RPM for a 4-pole motor (RPM := 120 * Hz / 4).',
      },
    ],
  },
  {
    id: 'hmi',
    number: '05',
    title: 'HMI (Human-Machine Interface)',
    shortTitle: 'HMI',
    difficulty: 'Intermediate',
    description:
      'Design clear, high-performance operator screens: buttons, indicators, alarm banners, navigation hierarchies, and PLC–HMI tag exchange.',
    diagramId: 'hmi-layout',
    quizId: 'quiz-hmi',
    lessons: [
      {
        id: 'hmi-intro',
        title: 'Introduction to HMI',
        durationMin: 8,
        summary: 'Replacing pushbuttons and pilot-lamp walls with industrial touchscreen panels connected to PLCs.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'The Operator’s Window',
            body: 'A Human-Machine Interface (HMI) is a ruggedized operator panel—usually mounted right on the machine cabinet door—allowing operators to start/stop sequences, adjust setpoints, view live gauges, and diagnose faults.',
          },
          {
            heading: 'HMI Does Not Replace the PLC',
            body: 'HMIs display and command; they do not execute deterministic real-time safety interlocks. If an HMI loses its screen or reboots, the PLC keeps running (or shuts down) safely.',
          },
        ],
        example: {
          title: 'Virtual Plant Panel',
          description: 'The live I/O switches and animated tank/conveyor view inside our PLC IDEs function like a compact HMI tied directly to virtual PLC tags.',
        },
        keyTakeaways: [
          'HMIs consolidate dozens of physical lamps, dials, and buttons.',
          'Always keep deterministic control logic inside the PLC.',
          'IP65/NEMA 4X ratings protect panels against washdowns and dust.',
        ],
        exercise: 'List five pieces of information an operator needs on the main overview screen of a water-pumping station.',
      },
      {
        id: 'hmi-design',
        title: 'High-Performance HMI Design (ISA-101)',
        durationMin: 11,
        summary: 'Why modern screens prefer calm muted palettes with bright color reserved strictly for abnormal states and active signals.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'Color by Exception',
            body: 'Legacy 1990s HMIs looked like blinking cartoons with neon pipes and spinning 3D pumps—making real alarms disappear in visual noise. ISA-101 High-Performance HMIs use low-contrast neutral slate/graphite backgrounds and reserve vibrant colors strictly for active equipment and alarms.',
          },
          {
            heading: 'Four-Level Screen Hierarchy',
            body: 'Level 1: Area overview (plant KPIs). Level 2: Unit control (one conveyor or tank). Level 3: Equipment detail (PID tuning, interlocks). Level 4: Diagnostics & help.',
          },
        ],
        example: {
          title: 'Situational Awareness',
          description: 'A level bar shows normal range as a subtle band and only flares amber/red when the tank crosses High or Low alarm limits.',
        },
        keyTakeaways: [
          'Reserve high-saturation colors for active states and abnormal alarms.',
          'Never convey critical state by color alone—pair with text/icons.',
          'Organize screens in a predictable 4-level hierarchy.',
        ],
        exercise: 'Critique why a bright red "Running" pipe on a lime-green background harms operator reaction time.',
      },
      {
        id: 'hmi-controls',
        title: 'Buttons, Indicators & Faceplates',
        durationMin: 9,
        summary: 'Momentary vs. maintained touch buttons, numeric entry limits, and reusable motor faceplates.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'Safe Operator Controls',
            body: 'Always enforce min/max limits on numeric setpoint fields (e.g., 0–100%) and ask for confirmation on destructive commands like "Purge Tank" or "Reset Shift Totals". Keep touch targets large enough for gloved hands (≥ 44 px).',
          },
          {
            heading: 'Reusable Faceplates',
            body: 'A faceplate is a standardized popup showing Auto/Manual mode, Start/Stop, run hours, and fault status for any motor or valve—saving engineering hours and cutting operator training time.',
          },
        ],
        example: {
          title: 'Stuck Momentary Bit Protection',
          description: 'If a network cable drops while pressing an HMI Start button, the PLC should reset the HMI command bit after accepting it ("set by HMI, reset by PLC").',
        },
        keyTakeaways: [
          'Enforce min/max bounds and confirmation dialogs on critical writes.',
          'Use "set by HMI, reset by PLC" for reliable command handshakes.',
          'Standardize controls with reusable faceplates.',
        ],
        exercise: 'Design a confirmation rule for an operator switching a mixer from Auto to Manual mode.',
      },
      {
        id: 'hmi-alarms',
        title: 'Alarm Displays & Diagnostics',
        durationMin: 10,
        summary: 'Priority tiers, active vs. acknowledged vs. cleared states, and avoiding alarm floods.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'Alarm Lifecycle',
            body: 'An alarm moves through four states: Normal → Active/Unacknowledged (flashing) → Active/Acknowledged (steady) → Cleared/Normal. Every alarm should include timestamp, priority, clear plain-language cause, and recommended operator action.',
          },
          {
            heading: 'Suppressing Nuisance Alarms',
            body: 'If a single power drop triggers 120 simultaneous "Motor Fault" popups, the operator is blinded. Add short debounce timers (e.g., 500 ms) and distinguish Critical Alarms from Informational Warnings.',
          },
        ],
        example: {
          title: 'Actionable Alarm Copy',
          description: 'Prefer "M1 Thermal Overload Tripped — Inspect conveyor jam before reset" over "ERR 0x42".',
        },
        keyTakeaways: [
          'Every alarm must be actionable and clearly prioritized.',
          'Use debounce timers to suppress chattering sensors.',
          'Keep a persistent top alarm banner visible on every screen.',
        ],
        exercise: 'Rewrite three cryptic error codes into clear, actionable HMI alarm messages.',
      },
      {
        id: 'hmi-monitoring',
        title: 'Monitoring Interfaces & Trends',
        durationMin: 9,
        summary: 'Sparklines, real-time trends, OEE counters, and showing context alongside raw numbers.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'Numbers Need Context',
            body: 'Seeing "74 °C" alone tells an operator little. Pairing it with a 15-minute trend line, normal operating band (65–80 °C), and upward slope immediately reveals whether the process is steady or drifting toward overheating.',
          },
          {
            heading: 'Key Production Metrics',
            body: 'Operators track OEE (Availability × Performance × Quality), cycle time, good/reject counts, and active recipe name.',
          },
        ],
        example: {
          title: 'Moving Analog Indicator',
          description: 'A vertical bar chart with normal band, setpoint tick, and alarm thresholds lets an operator scan 8 tanks in two seconds.',
        },
        keyTakeaways: [
          'Pair raw numbers with normal ranges and recent trends.',
          'Distinguish instant values from cumulative totals.',
          'Keep overview screens uncluttered for fast visual scanning.',
        ],
        exercise: 'Explain why a 10-minute trend graph detects a slowly failing pump faster than a single numeric readout.',
      },
      {
        id: 'hmi-comms',
        title: 'PLC–HMI Communication & Tag Databases',
        durationMin: 10,
        summary: 'Polling intervals, symbolic vs. register tags, heartbeat bits, and handling comms loss gracefully.',
        diagramId: 'hmi-layout',
        sections: [
          {
            heading: 'Tag Binding & Polling',
            body: 'Each button or gauge on an HMI links to a PLC tag (e.g., MotorRun or %QX0.0). The HMI polls visible screen tags periodically (typically 250–1000 ms) over Ethernet (PROFINET, Modbus TCP, OPC UA) or serial links.',
          },
          {
            heading: 'Heartbeat & Comm-Loss Indication',
            body: 'A toggling heartbeat bit or incrementing counter confirms the link is alive. If the heartbeat stops changing for 3 seconds, the HMI clearly flags "PLC Comms Lost" and grays out stale values so operators never act on frozen readings.',
          },
        ],
        example: {
          title: 'Pack Bits for Speed',
          description: 'Grouping 16 status booleans into one contiguous word reduces Modbus/Ethernet packet overhead dramatically.',
        },
        keyTakeaways: [
          'Poll only the tags needed for the currently visible screen.',
          'Monitor a heartbeat bit to detect frozen screens.',
          'Never leave stale readings looking live during a disconnect.',
        ],
        exercise: 'Describe what happens on an HMI screen if a heartbeat bit freezes for 5 seconds.',
      },
    ],
  },
  {
    id: 'scada',
    number: '06',
    title: 'SCADA Systems',
    shortTitle: 'SCADA',
    difficulty: 'Intermediate',
    description:
      'Explore Supervisory Control and Data Acquisition: plant-wide architecture, RTUs/PLCs, historians, ISA-18.2 alarm management, and enterprise applications.',
    diagramId: 'scada-architecture',
    quizId: 'quiz-scada',
    lessons: [
      {
        id: 'scada-arch',
        title: 'SCADA Architecture',
        durationMin: 10,
        summary: 'From single-machine HMIs to multi-site supervisory servers, RTUs, MTU, and web clients.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'HMI vs. SCADA',
            body: 'While an HMI oversees one local machine, SCADA (Supervisory Control and Data Acquisition) aggregates dozens of PLCs and RTUs across an entire factory, pipeline, or regional power grid into centralized servers with historical databases and reporting.',
          },
          {
            heading: 'Core Components',
            body: 'Field sites hold PLCs/RTUs; telemetry links (fiber, Ethernet, cellular, radio) relay data to the Master Terminal Unit (SCADA server), which stores history in a time-series historian and serves operator workstations and secure thin clients.',
          },
        ],
        example: {
          title: 'Municipal Water Network',
          description: 'One SCADA control room monitors 14 remote booster pump stations, 6 elevated water towers, and 1 treatment plant.',
        },
        keyTakeaways: [
          'SCADA spans multiple sites and controllers with centralized logging.',
          'RTUs excel in remote, rugged, battery/solar-powered field locations.',
          'Modern SCADA uses OPC UA, MQTT Sparkplug B, and redundant servers.',
        ],
        exercise: 'Compare when a simple touchscreen HMI is sufficient versus when a facility needs full SCADA.',
      },
      {
        id: 'scada-supervisory',
        title: 'Supervisory Monitoring & Role Access',
        durationMin: 9,
        summary: 'Geographic overviews, role-based permissions, audit trails, and network segmentation.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'Role-Based Access Control',
            body: 'SCADA enforces strict permissions: Viewers inspect dashboards, Operators adjust approved setpoints and acknowledge alarms, Engineers modify limits/screens, and every write is recorded in an immutable audit log (who, what, when, old/new value).',
          },
          {
            heading: 'OT/IT Segmentation (Purdue Model)',
            body: 'Never expose a PLC directly to the public internet. An industrial DMZ separates the corporate IT network from the OT control network, with firewalls allowing only controlled, authenticated data flows.',
          },
        ],
        example: {
          title: 'Audit Trail Entry',
          description: '2026-12-16 09:14:22 — Operator A. Patel changed Tank2.HighSP from 85% to 88%.',
        },
        keyTakeaways: [
          'Separate View, Operate, Engineer, and Admin privileges.',
          'Log every operator setpoint change for compliance and root-cause analysis.',
          'Isolate OT control networks behind a segmented DMZ.',
        ],
        exercise: 'Why must a regulated food or pharmaceutical plant keep audit logs of SCADA setpoint edits?',
      },
      {
        id: 'scada-daq',
        title: 'Data Acquisition & RTUs',
        durationMin: 10,
        summary: 'Poll/response vs. report-by-exception (RBE), store-and-forward buffering, and time synchronization.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'Polling vs. Report by Exception',
            body: 'Traditional polling asks every station for every tag every second. Report-by-Exception (RBE) transmits values only when they change beyond a deadband—slashing cellular bandwidth on remote pipelines and solar stations.',
          },
          {
            heading: 'Store-and-Forward',
            body: 'When a remote radio or cellular link drops, smart RTUs buffer timestamped readings locally and replay them once connectivity returns so historian charts never suffer missing gaps.',
          },
        ],
        example: {
          title: 'NTP/PTP Time Sync',
          description: 'Synchronizing clocks across all PLCs and servers lets engineers reconstruct the exact sequence of events (SOE) during a substation trip.',
        },
        keyTakeaways: [
          'RBE reduces bandwidth on constrained remote links.',
          'Store-and-forward prevents data gaps during outages.',
          'Accurate timestamps enable true sequence-of-events analysis.',
        ],
        exercise: 'When a cellular pump station loses signal for 2 hours, how does store-and-forward preserve the daily report?',
      },
      {
        id: 'scada-alarms',
        title: 'Plant-Wide Alarm Management',
        durationMin: 9,
        summary: 'ISA-18.2 alarm rationalization, shelving, escalation, and preventing alarm fatigue.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'ISA-18.2 Benchmarks',
            body: 'Industry guidelines recommend fewer than ~6–12 alarms per operator per hour during steady operation. Alarm rationalization reviews every alarm to confirm it has a unique cause, consequence, response time, and corrective action.',
          },
          {
            heading: 'Escalation & On-Call Routing',
            body: 'Unacknowledged critical alarms at unmanned sites automatically escalate via roster notifications to on-call engineers while tracking acknowledgment latency.',
          },
        ],
        example: {
          title: 'State-Based Suppression',
          description: 'When a pump is intentionally switched OFF for maintenance, suppress its "Low Discharge Pressure" alarm automatically.',
        },
        keyTakeaways: [
          'Target < 12 alarms per operator per hour in normal operation.',
          'Suppress expected alarms on deliberately shut-down equipment.',
          'Review top-10 "bad actor" chattering alarms every week.',
        ],
        exercise: 'Name two "bad actor" causes that create unnecessary SCADA alarm floods.',
      },
      {
        id: 'scada-logging',
        title: 'Data Logging & Process Historians',
        durationMin: 9,
        summary: 'Time-series compression, deadbands, batch reports, and turning raw telemetry into insight.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'Why a Historian Beats a Basic Spreadsheet',
            body: 'A plant with 50,000 tags sampled every second produces 4.3 billion rows per day. Process historians apply swinging-door / deadband compression to store years of high-resolution data compactly and query months of trends in milliseconds.',
          },
          {
            heading: 'Predictive Maintenance',
            body: 'Comparing a motor’s current draw and bearing temperature against last year’s baseline warns technicians weeks before an unplanned failure.',
          },
        ],
        example: {
          title: 'Deadband Logging',
          description: 'Record tank level only when it moves by ≥ 0.2% or at least once every 60 seconds.',
        },
        keyTakeaways: [
          'Historians optimize storage and retrieval of high-frequency time series.',
          'Deadband logging keeps meaningful changes while trimming flatline noise.',
          'Historical baselines unlock energy optimization and predictive maintenance.',
        ],
        exercise: 'What tags would you log every 1 second versus once every 15 minutes in a cold-storage warehouse?',
      },
      {
        id: 'scada-apps',
        title: 'Industrial SCADA Applications',
        durationMin: 8,
        summary: 'Power grids, water/wastewater, oil & gas, renewable farms, and smart manufacturing.',
        diagramId: 'scada-architecture',
        sections: [
          {
            heading: 'Critical Infrastructure',
            body: 'Electrical utilities use SCADA for substation breaker switching and load balancing. Solar and wind farms monitor hundreds of inverters and turbines. Water utilities track chlorine dosing, turbidity, and reservoir levels continuously.',
          },
        ],
        example: {
          title: 'Wind Farm Dispatch',
          description: 'SCADA curtails turbine output in seconds when grid operators report excess regional generation.',
        },
        keyTakeaways: [
          'SCADA underpins modern energy, water, transport, and manufacturing.',
          'Redundancy and cybersecurity are essential in critical infrastructure.',
        ],
        exercise: 'Pick one sector (energy, water, food) and outline 4 KPIs its SCADA dashboard should display.',
      },
    ],
  },
  {
    id: 'industrial-comm',
    number: '07',
    title: 'Industrial Communication',
    shortTitle: 'Industrial Comms',
    difficulty: 'Intermediate',
    description:
      'Connect PLCs, drives, HMIs, and remote I/O reliably using Modbus RTU & TCP, PROFINET, PROFIBUS, Industrial Ethernet, and PLC-to-PLC links.',
    diagramId: 'industrial-network',
    quizId: 'quiz-industrial-comm',
    lessons: [
      {
        id: 'comm-modbus',
        title: 'Modbus RTU & Modbus TCP',
        durationMin: 12,
        summary: 'The universal open protocol: coils, discrete inputs, holding registers, RS-485 wiring, and TCP port 502.',
        diagramId: 'industrial-network',
        sections: [
          {
            heading: 'Four Classic Register Tables',
            body: 'Modbus organizes every device into four tables: Coils (0xxxx, read/write bits), Discrete Inputs (1xxxx, read-only bits), Input Registers (3xxxx, read-only 16-bit words), and Holding Registers (4xxxx, read/write 16-bit words).',
          },
          {
            heading: 'RTU (Serial) vs. TCP (Ethernet)',
            body: 'Modbus RTU runs over RS-485 2-wire daisy-chained twisted pair (up to 1,200 m, matching baud/parity/stop bits, 120 Ω terminating resistors at both ends) with a CRC-16 check. Modbus TCP wraps frames inside Ethernet TCP/IP on port 502 for much higher speed and multiple concurrent clients.',
          },
        ],
        example: {
          title: 'Reading a VFD Frequency',
          description: 'PLC sends Function Code 03 (Read Holding Registers) to VFD node 1, register 40002 to retrieve actual output frequency (e.g., 4500 = 45.00 Hz).',
        },
        keyTakeaways: [
          'Modbus is simple, open, and supported by almost every VFD and meter.',
          'RS-485 requires a daisy-chain topology and 120 Ω end terminators.',
          'Note that standard Modbus lacks built-in encryption—keep it inside segmented OT networks.',
        ],
        exercise: 'Which Modbus function code reads Holding Registers, and which writes a single Coil?',
      },
      {
        id: 'comm-profinet',
        title: 'PROFINET',
        durationMin: 11,
        summary: 'Deterministic real-time Industrial Ethernet with GSDML device files, RT/IRT classes, and ring redundancy.',
        diagramId: 'industrial-network',
        sections: [
          {
            heading: 'Controller & IO-Devices',
            body: 'PROFINET uses standard Ethernet cabling (typically green shielded Cat5e/6) while bypassing the slow TCP/IP stack for cyclic real-time (RT) I/O frames—achieving 1–10 ms deterministic updates. IRT (Isochronous Real-Time) reaches sub-millisecond jitter for synchronized servo motion.',
          },
          {
            heading: 'Device Names & GSDML',
            body: 'PROFINET IO-Controllers locate devices by unique station name (e.g., "vfd-conveyor-01") and automatically assign IP addresses at startup. A vendor-supplied GSDML XML file tells the PLC software the exact I/O byte layout of each device.',
          },
        ],
        example: {
          title: 'MRP Ring Redundancy',
          description: 'Connecting switches in a ring with Media Redundancy Protocol heals a single broken Ethernet cable in under 200 ms without stopping the line.',
        },
        keyTakeaways: [
          'PROFINET delivers deterministic real-time I/O over standard Ethernet.',
          'Device Name + GSDML file streamline commissioning and replacement.',
          'MRP rings protect against single cable breaks.',
        ],
        exercise: 'Why does PROFINET RT skip the TCP/IP header for cyclic sensor and actuator packets?',
      },
      {
        id: 'comm-profibus',
        title: 'PROFIBUS (DP & PA)',
        durationMin: 10,
        summary: 'Proven serial fieldbus standards: high-speed PROFIBUS DP for factories and intrinsically safe PROFIBUS PA for process plants.',
        diagramId: 'industrial-network',
        sections: [
          {
            heading: 'PROFIBUS DP (Decentralized Peripherals)',
            body: 'Running over purple shielded RS-485 twisted pair at speeds from 9.6 kbps up to 12 Mbps, PROFIBUS DP connects master PLCs to drives, valve islands, and remote I/O using GSD configuration files and addresses 1–125.',
          },
          {
            heading: 'PROFIBUS PA (Process Automation)',
            body: 'Operating at a steady 31.25 kbps (MBP), PROFIBUS PA carries both power and data on one two-wire cable and is engineered for intrinsically safe explosive atmospheres (chemical, oil & gas).',
          },
        ],
        example: {
          title: 'Speed vs. Cable Length',
          description: 'At 12 Mbps, max PROFIBUS DP segment length is 100 m; at 187.5 kbps it reaches 1,000 m.',
        },
        keyTakeaways: [
          'PROFIBUS DP serves discrete factory automation up to 12 Mbps.',
          'PROFIBUS PA serves hazardous process instrumentation with bus power.',
          'Check termination switches on both ends of a PROFIBUS DP bus when troubleshooting.',
        ],
        exercise: 'A technician replaces a middle PROFIBUS connector and flips its termination switch ON. What happens to downstream nodes?',
      },
      {
        id: 'comm-ethernet',
        title: 'Industrial Ethernet',
        durationMin: 9,
        summary: 'Managed vs. unmanaged switches, shielded cabling, VLANs, QoS, and why office gear fails on factory floors.',
        diagramId: 'industrial-network',
        sections: [
          {
            heading: 'Industrial vs. Office Ethernet',
            body: 'Industrial switches feature wide temperature ratings (−40 to +70 °C), DIN-rail mounting, redundant 24 VDC power inputs, metal housings, and fanless cooling. Shielded cables (STP/SFTP) grounded properly reject electromagnetic noise from VFDs.',
          },
          {
            heading: 'Managed Switch Superpowers',
            body: 'Managed switches add VLAN isolation, QoS priority for real-time control packets, IGMP snooping (preventing multicast floods), SNMP diagnostics, and port mirroring for packet capture.',
          },
        ],
        example: {
          title: 'Cable Separation Rule',
          description: 'Route Ethernet cables at least 200 mm away from unshielded 400 VAC VFD motor leads, and cross at 90° angles when unavoidable.',
        },
        keyTakeaways: [
          'Always use industrial-rated switches and shielded cabling near motors.',
          'Managed switches provide diagnostics, VLANs, and multicast control.',
          'Separate signal cables from high-power VFD leads.',
        ],
        exercise: 'Why should an Ethernet cable cross a VFD power cable at 90 degrees instead of running parallel beside it?',
      },
      {
        id: 'comm-plc-to-plc',
        title: 'PLC-to-PLC Communication',
        durationMin: 9,
        summary: 'Interlocking adjacent machines with handshake bits, watchdogs, OPC UA, and clean interface contracts.',
        diagramId: 'industrial-network',
        sections: [
          {
            heading: 'Upstream / Downstream Handshakes',
            body: 'When Conveyor PLC A feeds Packaging PLC B, they exchange compact signals: "PartReady" (A→B), "ReadyToReceive" (B→A), "EStopOK", and a toggling "Heartbeat" bit. Keep interfaces tiny and well-documented.',
          },
          {
            heading: 'OPC UA & Cross-Vendor Exchange',
            body: 'When connecting PLCs from different vendors, OPC UA provides a secure, platform-independent, encrypted protocol with standardized data models—ideal for both controller-to-controller and SCADA integration.',
          },
        ],
        example: {
          title: 'Heartbeat Watchdog',
          description: 'PLC B runs two TON timers on PLC A’s 1 Hz pulse (one on HIGH, one on LOW). If either reaches 3 s, PLC B declares a comms fault and halts smoothly.',
        },
        keyTakeaways: [
          'Keep PLC-to-PLC data blocks concise with explicit ownership of each bit.',
          'Always include a bidirectional heartbeat watchdog timer.',
          'Use OPC UA for secure, vendor-neutral industrial interoperability.',
        ],
        exercise: 'Why must a PLC-to-PLC heartbeat monitor BOTH stuck-HIGH and stuck-LOW states?',
      },
    ],
  },
  {
    id: 'vfd-motor-control',
    number: '08',
    title: 'VFD and Motor Control',
    shortTitle: 'VFD & Motors',
    difficulty: 'Intermediate',
    description:
      'Learn how Variable Frequency Drives regulate AC motor speed and torque, save energy, reduce mechanical shock, and compare motor starting methods.',
    diagramId: 'vfd-drive',
    quizId: 'quiz-vfd-motor-control',
    lessons: [
      {
        id: 'vfd-intro',
        title: 'Introduction to Variable Frequency Drives',
        durationMin: 10,
        summary: 'Inside the three power stages of a VFD: Rectifier, DC Bus, and IGBT PWM Inverter.',
        diagramId: 'vfd-drive',
        sections: [
          {
            heading: 'Three Stages Inside Every VFD',
            body: '1) Rectifier: diodes convert incoming AC (50/60 Hz) into pulsating DC. 2) DC Bus: large capacitors smooth and store DC voltage (typically ~565 VDC for a 400 VAC drive). 3) Inverter: six fast IGBT transistors switch the DC bus using Pulse-Width Modulation (PWM) to synthesize adjustable-frequency, adjustable-voltage AC for the motor.',
          },
          {
            heading: 'Key Benefits',
            body: 'VFDs deliver smooth acceleration/deceleration ramps, eliminate massive starting inrush current, enable bidirectional speed control, protect motors against overload/phase loss, and drastically cut energy use on pumps and fans.',
          },
        ],
        example: {
          title: 'DC Bus Safety',
          description: 'Always wait 5–10 minutes after disconnecting VFD power and verify DC bus voltage is near 0 V before touching terminals—capacitors hold lethal charge.',
        },
        keyTakeaways: [
          'Rectifier (AC→DC) → DC Bus (filter) → Inverter (DC→PWM AC).',
          'VFDs cut inrush current, mechanical wear, and energy bills.',
          'Respect DC bus capacitor discharge times during maintenance.',
        ],
        exercise: 'Trace the path of electrical power from a 400 VAC 50 Hz mains panel to a 30 Hz motor shaft through a VFD.',
      },
      {
        id: 'vfd-speed',
        title: 'Speed, Frequency & V/Hz Control',
        durationMin: 11,
        summary: 'Maintaining constant Volts-per-Hertz ratio, acceleration/deceleration ramps, and the Affinity Laws for huge energy savings.',
        diagramId: 'vfd-drive',
        sections: [
          {
            heading: 'Why Keep Volts/Hz Constant?',
            body: 'Motor speed tracks frequency (Ns = 120 × f / P). However, lowering frequency without lowering voltage saturates the motor’s iron core, causing overheating and high current. Keeping a constant V/Hz ratio (e.g., 400 V / 50 Hz = 8 V/Hz) maintains steady magnetic flux and full rated torque across the speed range.',
          },
          {
            heading: 'Vector Control & Braking',
            body: 'For cranes, hoists, and extruders needing high torque near 0 Hz, sensorless vector or closed-loop flux vector drives regulate torque independently of flux. Fast stopping of heavy loads uses a dynamic braking resistor to burn off regenerated energy.',
          },
        ],
        example: {
          title: 'Centrifugal Fan Energy Savings',
          description: 'By the Affinity Laws, power scales with the CUBE of speed (P ∝ N³). Slowing a cooling fan by just 20% (to 80% speed) drops its power draw to 0.8³ = 51.2%—nearly half the electricity!',
        },
        keyTakeaways: [
          'Maintain constant V/Hz below base frequency to preserve torque and avoid saturation.',
          'Above base frequency, voltage caps out and torque decreases (constant-power region).',
          'Centrifugal pumps and fans follow the cube law: tiny speed drops yield massive energy savings.',
        ],
        exercise: 'For a 400 V, 50 Hz motor driven at 25 Hz under V/Hz control, what voltage does the VFD output?',
      },
      {
        id: 'vfd-starting',
        title: 'Motor Starting Methods Compared',
        durationMin: 11,
        summary: 'Direct-On-Line (DOL), Star-Delta (Y-Δ), Soft Starter, and VFD—inrush current, torque, cost, and best use cases.',
        diagramId: 'vfd-drive',
        sections: [
          {
            heading: 'DOL & Star-Delta',
            body: 'DOL connects full line voltage straight to the motor: lowest cost, 100% starting torque, but 6–8× inrush current (best for small motors < 7.5 kW). Star-Delta starts windings in Star (reducing starting voltage by √3 and current/torque to 1/3), then switches to Delta once up to speed via a timer.',
          },
          {
            heading: 'Soft Starter vs. VFD',
            body: 'A Soft Starter ramps voltage smoothly using SCR/thyristors during start/stop, then bypasses at fixed full speed—great for reducing water hammer on constant-speed pumps. Only a VFD provides continuous variable speed control throughout operation.',
          },
        ],
        example: {
          title: 'Star-Delta PLC Interlock',
          description: 'Include a 50–100 ms transition pause and interlock between Star and Delta contactors so both never close simultaneously.',
        },
        keyTakeaways: [
          'DOL: cheapest, full torque, high inrush (small motors).',
          'Star-Delta: 1/3 current & torque during start, requires 6-lead motor.',
          'Soft Starter: smooth ramp, fixed run speed. VFD: smooth ramp + full variable speed.',
        ],
        exercise: 'Choose the most cost-effective starter for (a) a 1.5 kW workshop fan and (b) a 30 kW variable-speed conveyor.',
        tryInIde: { language: 'ladder', sampleId: 'ld-start-stop', label: 'Try DOL Starter in IDE' },
      },
      {
        id: 'vfd-apps',
        title: 'Industrial Motor Control Applications',
        durationMin: 9,
        summary: 'Controlling a VFD from a PLC (Start/Stop, 4–20 mA speed ref, or fieldbus), constant-torque vs. variable-torque loads.',
        diagramId: 'vfd-drive',
        sections: [
          {
            heading: 'PLC-to-VFD Interface Options',
            body: 'Hardwired control uses PLC digital outputs for Run/Reverse, a 4–20 mA analog output for speed reference, and digital inputs for Fault/At-Speed. Fieldbus control (PROFINET / Modbus) replaces all those wires with one Ethernet/RS-485 cable carrying Control Word, Status Word, speed, current, and fault codes.',
          },
          {
            heading: 'Matching Drive to Load',
            body: 'Constant-torque loads (conveyors, mixers, hoists) require heavy-duty drives rated for 150% overload. Variable-torque loads (centrifugal pumps, HVAC fans) work smoothly on normal-duty drives rated for 110% overload.',
          },
        ],
        example: {
          title: 'Pump Pressure PID',
          description: 'A pressure transmitter feeds 4–20 mA into the PLC (or VFD built-in PID); the drive speeds up as valves open to hold a steady 4.0 bar.',
        },
        keyTakeaways: [
          'Fieldbus integration unlocks motor current, torque, and diagnostic fault codes.',
          'Separate constant-torque (conveyors) from variable-torque (fans/pumps) sizing.',
          'Use Safe Torque Off (STO) inputs for certified emergency stops.',
        ],
        exercise: 'List the advantages of reading a VFD fault code over Modbus TCP instead of only wiring a single "VFD Fault" relay bit.',
      },
    ],
  },
];

export const ALL_LESSONS = LEARNING_MODULES.flatMap((mod) =>
  mod.lessons.map((lesson) => ({ ...lesson, moduleId: mod.id, moduleTitle: mod.title })),
);

export const TOTAL_LESSON_COUNT = ALL_LESSONS.length;
