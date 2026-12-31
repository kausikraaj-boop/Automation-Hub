export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TopicQuiz {
  id: string;
  moduleId: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  questions: QuizQuestion[];
}

export const TOPIC_QUIZZES: TopicQuiz[] = [
  {
    id: 'quiz-automation-fundamentals',
    moduleId: 'automation-fundamentals',
    title: 'Automation Fundamentals',
    difficulty: 'Beginner',
    description: 'Control loops, industrial sensors, relays, contactors, and fail-safe wiring.',
    questions: [
      {
        id: 'q-af-1',
        prompt: 'What defines a closed-loop control system?',
        options: [
          'It runs strictly on a fixed timer with no sensors.',
          'It measures the process variable and feeds it back to compute error.',
          'It always operates at 400 VAC three-phase power.',
          'It requires an operator to push a button every cycle.',
        ],
        correctIndex: 1,
        explanation: 'Closed-loop systems compare measured feedback (PV) against the setpoint (SP) to correct disturbances automatically.',
      },
      {
        id: 'q-af-2',
        prompt: 'Which sensor detects ONLY metallic targets without physical contact?',
        options: ['Capacitive proximity sensor', 'Ultrasonic sensor', 'Inductive proximity sensor', 'Thermocouple'],
        correctIndex: 2,
        explanation: 'Inductive sensors generate an electromagnetic field that interacts with eddy currents in conductive metals.',
      },
      {
        id: 'q-af-3',
        prompt: 'Why are physical Emergency Stop pushbuttons wired Normally Closed (NC)?',
        options: [
          'To save copper wire inside the cabinet',
          'So a broken wire opens the circuit and stops the machine fail-safely',
          'Because PLCs cannot read Normally Open switches',
          'To increase current flow to the motor',
        ],
        correctIndex: 1,
        explanation: 'Fail-safe NC wiring ensures a broken conductor or loose terminal immediately halts equipment instead of masking a stop command.',
      },
      {
        id: 'q-af-4',
        prompt: 'What is the main benefit of a 4–20 mA analog loop over 0–10 V?',
        options: [
          'It transmits digital video over two wires',
          'A reading of 0 mA instantly reveals a broken wire (live-zero)',
          'It requires no power supply',
          'It only works with inductive switches',
        ],
        correctIndex: 1,
        explanation: 'Because 4 mA represents 0% scale, a 0 mA reading clearly distinguishes an open-wire fault from a valid zero reading.',
      },
    ],
  },
  {
    id: 'quiz-plc-fundamentals',
    moduleId: 'plc-fundamentals',
    title: 'PLC Fundamentals',
    difficulty: 'Beginner',
    description: 'PLC architecture, I/O addressing, memory tables, and the deterministic scan cycle.',
    questions: [
      {
        id: 'q-plc-1',
        prompt: 'What is the correct order of the standard PLC scan cycle?',
        options: [
          'Update Outputs → Run Logic → Read Inputs → Diagnostics',
          'Read Inputs → Run Logic → Update Outputs → Diagnostics',
          'Run Logic → Diagnostics → Read Inputs → Update Outputs',
          'Diagnostics → Update Outputs → Read Inputs → Run Logic',
        ],
        correctIndex: 1,
        explanation: 'PLCs snapshot inputs into the process image, run user logic top-to-bottom, write outputs, then run housekeeping.',
      },
      {
        id: 'q-plc-2',
        prompt: 'What happens if two standard output coils ( ) target Q0.0 on Rung 1 and Rung 4?',
        options: [
          'Both outputs physically merge in parallel',
          'The PLC rejects the hardware card',
          'Rung 4 overwrites Rung 1 in the output image table (last-rung-wins)',
          'Q0.0 stays permanently latched ON',
        ],
        correctIndex: 2,
        explanation: 'Because outputs update after scanning all rungs, the later standard coil overwrites the earlier result.',
      },
      {
        id: 'q-plc-3',
        prompt: 'What does a PLC watchdog timer protect against?',
        options: [
          'Unauthorized HMI screen brightness changes',
          'A stuck or excessively slow program scan exceeding its safe time limit',
          'Over-tightened DIN-rail mounting screws',
          'Low battery voltage in an operator tablet',
        ],
        correctIndex: 1,
        explanation: 'If a scan hangs (such as an infinite loop), the watchdog faults the CPU and puts outputs into a safe state.',
      },
      {
        id: 'q-plc-4',
        prompt: 'What does IEC address %QX0.2 represent?',
        options: ['Analog Input word 2', 'Digital Input byte 0, bit 2', 'Digital Output byte 0, bit 2', 'Internal Timer 2'],
        correctIndex: 2,
        explanation: 'Q denotes output, X denotes a single bit, 0 is the byte offset, and 2 is the bit offset (Q0.2).',
      },
    ],
  },
  {
    id: 'quiz-ladder-logic',
    moduleId: 'ladder-logic',
    title: 'Ladder Logic Programming',
    difficulty: 'Beginner',
    description: 'NO/NC contacts, coils, series/parallel logic, seal-in latches, TON/TOF, and CTU/CTD.',
    questions: [
      {
        id: 'q-ld-1',
        prompt: 'How do you implement a seal-in (latch) circuit in Ladder Logic?',
        options: [
          'Place the output coil before the Start button',
          'Wire an NO contact of the output bit in parallel with the Start contact',
          'Wire two Stop buttons in parallel',
          'Use an analog input address',
        ],
        correctIndex: 1,
        explanation: 'A parallel NO holding contact referencing Q0.0 maintains power flow after the momentary Start button is released.',
      },
      {
        id: 'q-ld-2',
        prompt: 'When does a TON (On-Delay) timer set its .Q output TRUE?',
        options: [
          'Immediately when input becomes TRUE',
          'After input turns FALSE and remains FALSE for PT',
          'After input stays continuously TRUE for preset duration PT',
          'Only once after power-up',
        ],
        correctIndex: 2,
        explanation: 'TON delays turning ON until elapsed time ET reaches preset time PT while IN stays TRUE.',
      },
      {
        id: 'q-ld-3',
        prompt: 'When a sensor stays continuously ON for 10 scans, how much does a CTU counter increment?',
        options: ['0', '1', '10', 'It resets to 0'],
        correctIndex: 1,
        explanation: 'CTU triggers on the rising edge (0→1 transition) of CU, so holding it ON counts only once.',
      },
      {
        id: 'q-ld-4',
        prompt: 'Which boolean gate is formed by two NO contacts placed side-by-side in series?',
        options: ['OR', 'NOR', 'AND', 'XOR'],
        correctIndex: 2,
        explanation: 'Both series contacts must be TRUE simultaneously for power to pass—implementing logical AND.',
      },
    ],
  },
  {
    id: 'quiz-structured-text',
    moduleId: 'structured-text',
    title: 'Structured Text Programming',
    difficulty: 'Intermediate',
    description: 'IEC 61131-3 ST syntax, operators, IF/CASE, loops, and timer/counter calls.',
    questions: [
      {
        id: 'q-st-1',
        prompt: 'Which operator performs variable assignment in IEC 61131-3 Structured Text?',
        options: ['=', '==', ':=', '<-'],
        correctIndex: 2,
        explanation: 'ST uses := for assignment, while = tests equality and <> tests inequality.',
      },
      {
        id: 'q-st-2',
        prompt: 'Why should you NEVER write "WHILE NOT Sensor DO END_WHILE;" in a PLC?',
        options: [
          'WHILE is not part of IEC 61131-3',
          'Inputs only refresh between scans, so it loops forever and trips the watchdog',
          'Sensors cannot be read inside ST',
          'It compiles into a timer automatically',
        ],
        correctIndex: 1,
        explanation: 'Wait conditions must span scan cycles using IF/CASE states rather than blocking inside one scan.',
      },
      {
        id: 'q-st-3',
        prompt: 'How do you write a 1.5-second TIME literal in Structured Text?',
        options: ['1.5sec', '"1500ms"', 'T#1.5s', 'TIME(1.5)'],
        correctIndex: 2,
        explanation: 'IEC 61131-3 prefixes duration literals with T# or TIME#, such as T#1.5s or T#1500ms.',
      },
      {
        id: 'q-st-4',
        prompt: 'What is the key difference between a FUNCTION and a FUNCTION_BLOCK?',
        options: [
          'A FUNCTION retains internal memory across scans; a FUNCTION_BLOCK does not',
          'A FUNCTION is stateless and returns one value; a FUNCTION_BLOCK retains instance state',
          'FUNCTIONs can only return BOOL',
          'FUNCTION_BLOCKs cannot use timers',
        ],
        correctIndex: 1,
        explanation: 'FUNCTIONs are stateless; FUNCTION_BLOCKs (like TON/CTU) are instantiated in VAR and preserve internal state.',
      },
    ],
  },
  {
    id: 'quiz-hmi',
    moduleId: 'hmi',
    title: 'HMI Design & Integration',
    difficulty: 'Intermediate',
    description: 'ISA-101 high-performance graphics, alarms, faceplates, and PLC–HMI links.',
    questions: [
      {
        id: 'q-hmi-1',
        prompt: 'According to ISA-101 High-Performance HMI guidelines, how should bright saturated colors be used?',
        options: [
          'Across all decorative pipes and backgrounds',
          'Reserved strictly for abnormal alarms and active signals',
          'Randomized per shift to keep operators awake',
          'Only on the company logo',
        ],
        correctIndex: 1,
        explanation: 'Low-contrast neutral backgrounds make abnormal alarms and active equipment jump out immediately.',
      },
      {
        id: 'q-hmi-2',
        prompt: 'What does a PLC–HMI "heartbeat" bit detect?',
        options: [
          'Motor bearing vibration',
          'Loss of communication or a frozen PLC/HMI connection',
          'Tank water temperature',
          'Excessive screen brightness',
        ],
        correctIndex: 1,
        explanation: 'If the toggling heartbeat stops changing, the HMI warns that values are stale.',
      },
      {
        id: 'q-hmi-3',
        prompt: 'What does "set by HMI, reset by PLC" prevent for a momentary Start command?',
        options: [
          'A stuck-ON command bit if the network drops while the button is pressed',
          'Using a password to log in',
          'Slow screen redraws',
          'High voltage on the touchscreen',
        ],
        correctIndex: 0,
        explanation: 'Having the PLC clear the command bit after reading it guarantees a dropped release packet cannot leave a button stuck ON.',
      },
    ],
  },
  {
    id: 'quiz-scada',
    moduleId: 'scada',
    title: 'SCADA Systems',
    difficulty: 'Intermediate',
    description: 'Supervisory architecture, RTUs, historians, alarm benchmarks, and OT security.',
    questions: [
      {
        id: 'q-scada-1',
        prompt: 'How does "store-and-forward" help remote SCADA RTUs?',
        options: [
          'It physically mails spare parts to the site',
          'It buffers timestamped data during outages and uploads it once reconnected',
          'It disables all local safety interlocks',
          'It deletes old records every minute',
        ],
        correctIndex: 1,
        explanation: 'Store-and-forward prevents missing gaps in the central historian when radio or cellular links drop.',
      },
      {
        id: 'q-scada-2',
        prompt: 'Roughly how many alarms per operator per hour does ISA-18.2 target during steady operation?',
        options: ['Over 200', 'Fewer than ~6–12', 'Exactly 100', 'Alarms should be disabled completely'],
        correctIndex: 1,
        explanation: 'Keeping alarm rates manageable prevents alarm fatigue and lets operators respond effectively.',
      },
      {
        id: 'q-scada-3',
        prompt: 'Why should an industrial DMZ separate corporate IT from the SCADA/PLC OT network?',
        options: [
          'To make PLCs run at 10× clock speed',
          'To isolate and protect critical control systems from untrusted external traffic',
          'Because PLCs cannot use Ethernet cables',
          'To eliminate the need for passwords',
        ],
        correctIndex: 1,
        explanation: 'Segmentation restricts access paths and protects deterministic control networks from IT-side threats.',
      },
    ],
  },
  {
    id: 'quiz-industrial-comm',
    moduleId: 'industrial-comm',
    title: 'Industrial Communication',
    difficulty: 'Intermediate',
    description: 'Modbus RTU/TCP, PROFINET, PROFIBUS, Industrial Ethernet, and PLC-to-PLC links.',
    questions: [
      {
        id: 'q-comm-1',
        prompt: 'Which TCP port does Modbus TCP use by default?',
        options: ['80', '443', '502', '8080'],
        correctIndex: 2,
        explanation: 'Modbus TCP listens on registered TCP port 502.',
      },
      {
        id: 'q-comm-2',
        prompt: 'What physical resistor value terminates both ends of an RS-485 Modbus RTU bus?',
        options: ['10 Ω', '120 Ω', '10 kΩ', '1 MΩ'],
        correctIndex: 1,
        explanation: '120 Ω resistors at the two physical ends match cable characteristic impedance and stop signal reflections.',
      },
      {
        id: 'q-comm-3',
        prompt: 'How should an Industrial Ethernet cable cross a high-power VFD motor cable?',
        options: ['Run tightly taped parallel to it', 'Cross at a 90° angle and separate parallel runs', 'Splice their shields into L1', 'Twist them together'],
        correctIndex: 1,
        explanation: 'Crossing perpendicularly minimizes inductive EMI coupling from high-frequency PWM motor leads.',
      },
    ],
  },
  {
    id: 'quiz-vfd-motor-control',
    moduleId: 'vfd-motor-control',
    title: 'VFD & Motor Control',
    difficulty: 'Intermediate',
    description: 'VFD power stages, V/Hz ratio, Affinity Laws, and motor starting methods.',
    questions: [
      {
        id: 'q-vfd-1',
        prompt: 'What are the three main internal power stages of a standard AC VFD?',
        options: [
          'Amplifier → Relay → Transformer',
          'Rectifier → DC Bus → PWM Inverter',
          'Battery → Fuse → Contactor',
          'Encoder → PLC → Solenoid',
        ],
        correctIndex: 1,
        explanation: 'The rectifier converts AC to DC, the DC bus filters it, and the IGBT inverter creates variable-frequency PWM AC.',
      },
      {
        id: 'q-vfd-2',
        prompt: 'A 400 V, 50 Hz motor runs at 25 Hz under constant V/Hz control. What is the target output voltage?',
        options: ['100 V', '200 V', '400 V', '800 V'],
        correctIndex: 1,
        explanation: '400 V / 50 Hz = 8 V/Hz; at 25 Hz, 25 × 8 = 200 V preserves steady magnetic flux.',
      },
      {
        id: 'q-vfd-3',
        prompt: 'By the Affinity Laws, reducing a centrifugal fan’s speed by 20% reduces its power draw by roughly:',
        options: ['5%', '20%', 'Nearly 50%', '90%'],
        correctIndex: 2,
        explanation: 'Power varies with the cube of speed: 0.8³ = 0.512 (~48.8% energy savings).',
      },
      {
        id: 'q-vfd-4',
        prompt: 'How do you reverse the rotation direction of a three-phase AC induction motor?',
        options: [
          'Double the supply voltage',
          'Swap any two of the three supply phases',
          'Remove the thermal overload relay',
          'Connect a 24 VDC battery across L1 and ground',
        ],
        correctIndex: 1,
        explanation: 'Swapping any two phases reverses the direction of the rotating stator magnetic field.',
      },
    ],
  },
];
