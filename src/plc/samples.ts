import { createInitialMemory, executeLadderScan } from './ladderEngine';
import { createStRuntime, executeStScan } from './stInterpreter';
import { parseSt } from './stParser';
import type {
  InstructionDoc,
  LadderRung,
  LadderSampleProgram,
  PlcChallenge,
  StSampleProgram,
} from './types';

export const LADDER_SAMPLES: LadderSampleProgram[] = [
  {
    id: 'ld-start-stop',
    name: 'Start / Stop Motor Control',
    description: 'Direct-on-line motor control with Start enable, Stop pushbutton, and Overload protection contact.',
    difficulty: 'Beginner',
    plantScene: 'motor',
    inputLabels: {
      'I0.0': 'Start Switch',
      'I0.1': 'Stop Button',
      'I0.2': 'Overload Fault',
    },
    outputLabels: {
      'Q0.0': 'Main Motor (M1)',
      'Q0.1': 'Run Pilot Lamp',
      'Q0.2': 'Fault Alarm Lamp',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Energize motor when Start is active and Stop & Overload are clear',
        nodes: [
          { kind: 'element', element: { id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' } },
          { kind: 'element', element: { id: 'e2', type: 'NC', address: 'I0.1', label: 'Stop' } },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.2', label: 'Overload' } },
        ],
        outputs: [
          { id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Motor M1' },
          { id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Run Lamp' },
        ],
      },
      {
        id: 'r2',
        comment: 'Illuminate Fault lamp when Overload trips',
        nodes: [
          { kind: 'element', element: { id: 'e4', type: 'NO', address: 'I0.2', label: 'Overload' } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.2', label: 'Fault Lamp' }],
      },
    ],
  },
  {
    id: 'ld-motor-latch',
    name: 'Motor Latching Circuit (Seal-In)',
    description: 'Classic 3-wire seal-in circuit using a parallel OR branch so a momentary Start pulse keeps the motor running until Stop is pressed.',
    difficulty: 'Beginner',
    plantScene: 'motor',
    inputLabels: {
      'I0.0': 'Start PB (Pulse)',
      'I0.1': 'Stop PB',
      'I0.2': 'E-Stop / Overload',
    },
    outputLabels: {
      'Q0.0': 'Motor M1 (Latched)',
      'Q0.1': 'Running Indicator',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Seal-in latch: Start (I0.0) in parallel with Q0.0 holding contact',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Start PB' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'M1 Seal-In' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop PB' } },
          { kind: 'element', element: { id: 'e4', type: 'NC', address: 'I0.2', label: 'E-Stop' } },
        ],
        outputs: [
          { id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Motor M1' },
          { id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Run Lamp' },
        ],
      },
    ],
  },
  {
    id: 'ld-traffic-light',
    name: 'Traffic Light Control',
    description: 'Automated Red → Green → Yellow intersection cycle driven by three cascading TON on-delay timers.',
    difficulty: 'Intermediate',
    plantScene: 'traffic',
    inputLabels: {
      'I0.0': 'System Enable',
    },
    outputLabels: {
      'Q0.0': 'Red Light',
      'Q0.1': 'Yellow Light',
      'Q0.2': 'Green Light',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Red phase timer (3.0 s) — resets when Yellow finishes',
        nodes: [
          { kind: 'element', element: { id: 'e1', type: 'NO', address: 'I0.0', label: 'Enable' } },
          { kind: 'element', element: { id: 'e2', type: 'NC', address: 'T_YEL.Q', label: 'Cycle Rst' } },
          { kind: 'element', element: { id: 't1', type: 'TON', address: 'T_RED', label: 'Red Timer', presetMs: 3000 } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'M0.0', label: 'Red Done' }],
      },
      {
        id: 'r2',
        comment: 'Green phase timer (3.0 s) starts after Red finishes',
        nodes: [
          { kind: 'element', element: { id: 'e3', type: 'NO', address: 'T_RED.Q', label: 'Red Done' } },
          { kind: 'element', element: { id: 'e4', type: 'NC', address: 'T_YEL.Q', label: 'Cycle Rst' } },
          { kind: 'element', element: { id: 't2', type: 'TON', address: 'T_GRN', label: 'Green Timer', presetMs: 3000 } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'M0.1', label: 'Green Done' }],
      },
      {
        id: 'r3',
        comment: 'Yellow phase timer (1.5 s) starts after Green finishes',
        nodes: [
          { kind: 'element', element: { id: 'e5', type: 'NO', address: 'T_GRN.Q', label: 'Green Done' } },
          { kind: 'element', element: { id: 't3', type: 'TON', address: 'T_YEL', label: 'Yellow Timer', presetMs: 1500 } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'M0.2', label: 'Cycle End' }],
      },
      {
        id: 'r4',
        comment: 'Drive Red, Green, and Yellow outputs based on active timer window',
        nodes: [
          { kind: 'element', element: { id: 'e6', type: 'NO', address: 'I0.0', label: 'Enable' } },
          { kind: 'element', element: { id: 'e7', type: 'NC', address: 'T_RED.Q', label: '!RedDone' } },
        ],
        outputs: [{ id: 'o4', type: 'OUT', address: 'Q0.0', label: 'Red Light' }],
      },
      {
        id: 'r5',
        comment: 'Green output active after Red finishes and before Green finishes',
        nodes: [
          { kind: 'element', element: { id: 'e8', type: 'NO', address: 'I0.0', label: 'Enable' } },
          { kind: 'element', element: { id: 'e9', type: 'NO', address: 'T_RED.Q', label: 'RedDone' } },
          { kind: 'element', element: { id: 'e10', type: 'NC', address: 'T_GRN.Q', label: '!GrnDone' } },
        ],
        outputs: [{ id: 'o5', type: 'OUT', address: 'Q0.2', label: 'Green Light' }],
      },
      {
        id: 'r6',
        comment: 'Yellow output active after Green finishes',
        nodes: [
          { kind: 'element', element: { id: 'e11', type: 'NO', address: 'I0.0', label: 'Enable' } },
          { kind: 'element', element: { id: 'e12', type: 'NO', address: 'T_GRN.Q', label: 'GrnDone' } },
          { kind: 'element', element: { id: 'e13', type: 'NC', address: 'T_YEL.Q', label: '!YelDone' } },
        ],
        outputs: [{ id: 'o6', type: 'OUT', address: 'Q0.1', label: 'Yellow Light' }],
      },
    ],
  },
  {
    id: 'ld-conveyor',
    name: 'Conveyor Belt Control',
    description: 'Latched conveyor belt with proximity sensor detection, automated batch counter (CTU), and pusher actuator.',
    difficulty: 'Intermediate',
    plantScene: 'conveyor',
    inputLabels: {
      'I0.0': 'Start Belt',
      'I0.1': 'Stop Belt',
      'I0.2': 'Part Sensor (Prox)',
      'I0.3': 'Reset Counter',
    },
    outputLabels: {
      'Q0.0': 'Conveyor Motor',
      'Q0.1': 'Diverter / Pusher',
      'Q0.2': 'Batch Full Lamp',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Latch conveyor run state; halt when Stop pressed or batch count reached',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'Belt Latch' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop' } },
          { kind: 'element', element: { id: 'e4', type: 'NC', address: 'C_BATCH.Q', label: '!Full' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Belt Motor' }],
      },
      {
        id: 'r2',
        comment: 'Count passing parts (target 5); reset with I0.3',
        nodes: [
          { kind: 'element', element: { id: 'e5', type: 'NO', address: 'I0.2', label: 'Part Sensor' } },
          { kind: 'element', element: { id: 'c1', type: 'CTU', address: 'C_BATCH', label: 'Part Count', presetValue: 5, resetAddress: 'I0.3' } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.2', label: 'Batch Full' }],
      },
      {
        id: 'r3',
        comment: 'Pulse diverter actuator while part is detected at station',
        nodes: [
          { kind: 'element', element: { id: 'e6', type: 'NO', address: 'Q0.0', label: 'Belt Run' } },
          { kind: 'element', element: { id: 'e7', type: 'NO', address: 'I0.2', label: 'Part Sensor' } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.1', label: 'Pusher' }],
      },
    ],
  },
  {
    id: 'ld-water-level',
    name: 'Automatic Water-Level Control',
    description: 'Starts the fill pump when Low-Level switch triggers and latches ON until High-Level switch detects a full tank.',
    difficulty: 'Beginner',
    plantScene: 'tank',
    inputLabels: {
      'I0.0': 'Low-Level Trigger',
      'I0.1': 'High-Level Full',
      'I0.2': 'Emergency Stop',
      'I0.3': 'Drain Valve Open',
    },
    outputLabels: {
      'Q0.0': 'Fill Pump Motor',
      'Q0.1': 'Tank Full Lamp',
      'Q0.2': 'Low-Level Warning',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Start pump on Low-Level trigger; stop when High-Level or E-Stop activates',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Low Switch' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'Pump Seal' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'High Switch' } },
          { kind: 'element', element: { id: 'e4', type: 'NC', address: 'I0.2', label: 'E-Stop' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Fill Pump' }],
      },
      {
        id: 'r2',
        comment: 'High-level full indicator',
        nodes: [{ kind: 'element', element: { id: 'e5', type: 'NO', address: 'I0.1', label: 'High Switch' } }],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Full Lamp' }],
      },
      {
        id: 'r3',
        comment: 'Low-level warning indicator',
        nodes: [{ kind: 'element', element: { id: 'e6', type: 'NO', address: 'I0.0', label: 'Low Switch' } }],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.2', label: 'Low Warn' }],
      },
    ],
  },
  {
    id: 'ld-sequential-motors',
    name: 'Sequential Motor Operation',
    description: 'Staggered 3-motor startup: M1 starts immediately, M2 starts 2 s later, and M3 starts 2 s after M2 to limit inrush current.',
    difficulty: 'Intermediate',
    plantScene: 'sequence',
    inputLabels: {
      'I0.0': 'Master Start PB',
      'I0.1': 'Master Stop PB',
    },
    outputLabels: {
      'Q0.0': 'Motor 1 (Feed)',
      'Q0.1': 'Motor 2 (Main)',
      'Q0.2': 'Motor 3 (Discharge)',
    },
    rungs: [
      {
        id: 'r1',
        comment: 'Master Start/Stop latches Motor 1 immediately',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'M1 Latch' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Motor 1' }],
      },
      {
        id: 'r2',
        comment: 'Delay 2.0 s after M1 starts, then energize Motor 2',
        nodes: [
          { kind: 'element', element: { id: 'e4', type: 'NO', address: 'Q0.0', label: 'M1 Run' } },
          { kind: 'element', element: { id: 't1', type: 'TON', address: 'T_M2', label: 'Delay M2', presetMs: 2000 } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Motor 2' }],
      },
      {
        id: 'r3',
        comment: 'Delay 2.0 s after M2 starts, then energize Motor 3',
        nodes: [
          { kind: 'element', element: { id: 'e5', type: 'NO', address: 'Q0.1', label: 'M2 Run' } },
          { kind: 'element', element: { id: 't2', type: 'TON', address: 'T_M3', label: 'Delay M3', presetMs: 2000 } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.2', label: 'Motor 3' }],
      },
    ],
  },
];

export const ST_SAMPLES: StSampleProgram[] = [
  {
    id: 'st-start-stop',
    name: 'Start / Stop Motor Control',
    description: 'Direct-on-line motor control using boolean logic and IF/ELSE fault handling.',
    difficulty: 'Beginner',
    plantScene: 'motor',
    inputLabels: {
      'I0.0': 'Start Switch',
      'I0.1': 'Stop Button',
      'I0.2': 'Overload Fault',
    },
    outputLabels: {
      'Q0.0': 'Main Motor (M1)',
      'Q0.1': 'Run Pilot Lamp',
      'Q0.2': 'Fault Alarm Lamp',
    },
    code: `PROGRAM StartStopMotor
  VAR
    StartBtn AT %IX0.0 : BOOL;
    StopBtn  AT %IX0.1 : BOOL;
    Overload AT %IX0.2 : BOOL;
    Motor    AT %QX0.0 : BOOL;
    RunLamp  AT %QX0.1 : BOOL;
    Fault    AT %QX0.2 : BOOL;
  END_VAR

  IF StartBtn AND NOT StopBtn AND NOT Overload THEN
    Motor := TRUE;
  ELSE
    Motor := FALSE;
  END_IF;

  RunLamp := Motor;
  Fault := Overload;
END_PROGRAM
`,
  },
  {
    id: 'st-motor-latch',
    name: 'Motor Latching Circuit',
    description: 'Self-holding seal-in equation using boolean OR/AND with Stop priority.',
    difficulty: 'Beginner',
    plantScene: 'motor',
    inputLabels: {
      'I0.0': 'Start PB (Pulse)',
      'I0.1': 'Stop PB',
      'I0.2': 'E-Stop / Overload',
    },
    outputLabels: {
      'Q0.0': 'Motor M1 (Latched)',
      'Q0.1': 'Running Indicator',
    },
    code: `PROGRAM MotorLatch
  VAR
    StartPB  AT %IX0.0 : BOOL;
    StopPB   AT %IX0.1 : BOOL;
    EStop    AT %IX0.2 : BOOL;
    MotorRun AT %QX0.0 : BOOL;
    RunLamp  AT %QX0.1 : BOOL;
    StartCount : INT := 0;
    PrevRun : BOOL := FALSE;
  END_VAR

  (* Stop-dominant seal-in equation *)
  MotorRun := (StartPB OR MotorRun) AND NOT StopPB AND NOT EStop;
  RunLamp := MotorRun;

  IF MotorRun AND NOT PrevRun THEN
    StartCount := StartCount + 1;
  END_IF;
  PrevRun := MotorRun;
END_PROGRAM
`,
  },
  {
    id: 'st-traffic-light',
    name: 'Traffic Light State Machine',
    description: 'Clean finite-state machine using CASE ... OF and a reusable TON timer.',
    difficulty: 'Intermediate',
    plantScene: 'traffic',
    inputLabels: {
      'I0.0': 'System Enable',
    },
    outputLabels: {
      'Q0.0': 'Red Light',
      'Q0.1': 'Yellow Light',
      'Q0.2': 'Green Light',
    },
    code: `PROGRAM TrafficLight
  VAR
    Enable AT %IX0.0 : BOOL;
    Red    AT %QX0.0 : BOOL;
    Yellow AT %QX0.1 : BOOL;
    Green  AT %QX0.2 : BOOL;
    State  : INT := 0; (* 0=RED, 1=GREEN, 2=YELLOW *)
    PhaseT : TON;
    Duration : TIME := T#3s;
  END_VAR

  IF NOT Enable THEN
    State := 0;
    Red := FALSE;
    Yellow := FALSE;
    Green := FALSE;
    PhaseT(IN := FALSE, PT := T#3s);
  ELSE
    CASE State OF
      0:
        Red := TRUE; Yellow := FALSE; Green := FALSE;
        Duration := T#3s;
      1:
        Red := FALSE; Yellow := FALSE; Green := TRUE;
        Duration := T#3s;
      2:
        Red := FALSE; Yellow := TRUE; Green := FALSE;
        Duration := T#1.5s;
    ELSE
      State := 0;
    END_CASE;

    PhaseT(IN := TRUE, PT := Duration);
    IF PhaseT.Q THEN
      PhaseT(IN := FALSE, PT := Duration);
      State := (State + 1) MOD 3;
    END_IF;
  END_IF;
END_PROGRAM
`,
  },
  {
    id: 'st-conveyor',
    name: 'Conveyor Belt & Batch Counter',
    description: 'Controls a latched conveyor belt, counts parts with CTU, and fires a diverter.',
    difficulty: 'Intermediate',
    plantScene: 'conveyor',
    inputLabels: {
      'I0.0': 'Start Belt',
      'I0.1': 'Stop Belt',
      'I0.2': 'Part Sensor (Prox)',
      'I0.3': 'Reset Counter',
    },
    outputLabels: {
      'Q0.0': 'Conveyor Motor',
      'Q0.1': 'Diverter / Pusher',
      'Q0.2': 'Batch Full Lamp',
    },
    code: `PROGRAM ConveyorBatch
  VAR
    StartBtn AT %IX0.0 : BOOL;
    StopBtn  AT %IX0.1 : BOOL;
    Sensor   AT %IX0.2 : BOOL;
    ResetBtn AT %IX0.3 : BOOL;
    Belt     AT %QX0.0 : BOOL;
    Pusher   AT %QX0.1 : BOOL;
    BatchEnd AT %QX0.2 : BOOL;
    Counter  : CTU;
    Parts    : INT := 0;
  END_VAR

  Counter(CU := Sensor, R := ResetBtn, PV := 5);
  Parts := Counter.CV;
  BatchEnd := Counter.Q;

  Belt := (StartBtn OR Belt) AND NOT StopBtn AND NOT BatchEnd;
  Pusher := Belt AND Sensor;
END_PROGRAM
`,
  },
  {
    id: 'st-water-level',
    name: 'Automatic Water-Level Control',
    description: 'Hysteresis pump control with a custom scaling FUNCTION block preview.',
    difficulty: 'Beginner',
    plantScene: 'tank',
    inputLabels: {
      'I0.0': 'Low-Level Trigger',
      'I0.1': 'High-Level Full',
      'I0.2': 'Emergency Stop',
      'I0.3': 'Drain Valve Open',
    },
    outputLabels: {
      'Q0.0': 'Fill Pump Motor',
      'Q0.1': 'Tank Full Lamp',
      'Q0.2': 'Low-Level Warning',
    },
    code: `PROGRAM WaterLevelControl
  VAR
    LowSw  AT %IX0.0 : BOOL;
    HighSw AT %IX0.1 : BOOL;
    EStop  AT %IX0.2 : BOOL;
    Pump   AT %QX0.0 : BOOL;
    Full   AT %QX0.1 : BOOL;
    LowLed AT %QX0.2 : BOOL;
    LevelPct : INT := 50;
  END_VAR

  IF EStop THEN
    Pump := FALSE;
  ELSIF LowSw THEN
    Pump := TRUE;
  ELSIF HighSw THEN
    Pump := FALSE;
  END_IF;

  IF HighSw THEN
    LevelPct := 100;
  ELSIF LowSw THEN
    LevelPct := 15;
  END_IF;

  Full := HighSw;
  LowLed := LowSw;
END_PROGRAM
`,
  },
  {
    id: 'st-sequential-motors',
    name: 'Sequential Motor Startup',
    description: 'Cascaded three-motor startup using two TON delay timers and active motor tally.',
    difficulty: 'Intermediate',
    plantScene: 'sequence',
    inputLabels: {
      'I0.0': 'Master Start PB',
      'I0.1': 'Master Stop PB',
    },
    outputLabels: {
      'Q0.0': 'Motor 1 (Feed)',
      'Q0.1': 'Motor 2 (Main)',
      'Q0.2': 'Motor 3 (Discharge)',
    },
    code: `PROGRAM SequentialMotors
  VAR
    StartPB AT %IX0.0 : BOOL;
    StopPB  AT %IX0.1 : BOOL;
    M1      AT %QX0.0 : BOOL;
    M2      AT %QX0.1 : BOOL;
    M3      AT %QX0.2 : BOOL;
    T_M2    : TON;
    T_M3    : TON;
    ActiveCount : INT := 0;
  END_VAR

  M1 := (StartPB OR M1) AND NOT StopPB;
  T_M2(IN := M1, PT := T#2s);
  M2 := T_M2.Q;
  T_M3(IN := M2, PT := T#2s);
  M3 := T_M3.Q;

  ActiveCount := 0;
  IF M1 THEN ActiveCount := ActiveCount + 1; END_IF;
  IF M2 THEN ActiveCount := ActiveCount + 1; END_IF;
  IF M3 THEN ActiveCount := ActiveCount + 1; END_IF;
END_PROGRAM
`,
  },
];

export const PLC_CHALLENGES: PlcChallenge[] = [
  {
    id: 'ch-ld-two-hand',
    title: 'Two-Hand Safety Press',
    language: 'ladder',
    difficulty: 'Beginner',
    plantScene: 'motor',
    objective: 'Energize the press output Q0.0 ONLY when BOTH Left Button (I0.0) and Right Button (I0.1) are pressed simultaneously, and E-Stop (I0.2) is NOT pressed.',
    hint: 'Place NO I0.0, NO I0.1, and NC I0.2 in series on Rung 1 driving OUT Q0.0.',
    inputLabels: { 'I0.0': 'Left PB', 'I0.1': 'Right PB', 'I0.2': 'E-Stop' },
    outputLabels: { 'Q0.0': 'Press Actuator' },
    starterLadder: [
      {
        id: 'r1',
        comment: 'Build a two-hand safety interlock driving Q0.0',
        nodes: [{ kind: 'element', element: { id: 'e1', type: 'NO', address: 'I0.0', label: 'Left PB' } }],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Press' }],
      },
    ],
    steps: [
      { description: 'Both buttons released → Press OFF', setInputs: { 'I0.0': false, 'I0.1': false, 'I0.2': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Only Left pressed → Press OFF', setInputs: { 'I0.0': true, 'I0.1': false, 'I0.2': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Only Right pressed → Press OFF', setInputs: { 'I0.0': false, 'I0.1': true, 'I0.2': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Both pressed, no E-Stop → Press ON', setInputs: { 'I0.0': true, 'I0.1': true, 'I0.2': false }, scans: 2, expectOutputs: { 'Q0.0': true } },
      { description: 'Both pressed + E-Stop active → Press OFF', setInputs: { 'I0.0': true, 'I0.1': true, 'I0.2': true }, scans: 2, expectOutputs: { 'Q0.0': false } },
    ],
  },
  {
    id: 'ch-ld-latch',
    title: 'Seal-In Motor Latch',
    language: 'ladder',
    difficulty: 'Beginner',
    plantScene: 'motor',
    objective: 'Build a latch so pulsing Start (I0.0) turns Motor Q0.0 ON and keeps it ON after I0.0 returns OFF. Pressing Stop (I0.1) must turn Q0.0 OFF.',
    hint: 'Use a parallel OR branch with NO I0.0 and NO Q0.0, followed by NC I0.1 and OUT Q0.0.',
    inputLabels: { 'I0.0': 'Start PB', 'I0.1': 'Stop PB' },
    outputLabels: { 'Q0.0': 'Motor M1' },
    steps: [
      { description: 'Initially OFF', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Pulse Start ON → Motor ON', setInputs: { 'I0.0': true, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': true } },
      { description: 'Release Start → Motor stays ON', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 3, expectOutputs: { 'Q0.0': true } },
      { description: 'Press Stop → Motor turns OFF', setInputs: { 'I0.0': false, 'I0.1': true }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Release Stop → Motor stays OFF', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
    ],
  },
  {
    id: 'ch-ld-delay',
    title: 'Delayed Fan Start',
    language: 'ladder',
    difficulty: 'Intermediate',
    plantScene: 'sequence',
    objective: 'When Enable (I0.0) turns ON, wait 1000 ms (1 s) before energizing Exhaust Fan (Q0.0). When I0.0 turns OFF, immediately turn Q0.0 OFF.',
    hint: 'Place NO I0.0 in series with a TON timer (preset 1000 ms) driving OUT Q0.0.',
    inputLabels: { 'I0.0': 'Enable' },
    outputLabels: { 'Q0.0': 'Exhaust Fan' },
    steps: [
      { description: 'Enable OFF → Fan OFF', setInputs: { 'I0.0': false }, scans: 2, dtMs: 100, expectOutputs: { 'Q0.0': false } },
      { description: 'Enable ON for 500 ms → Fan still OFF', setInputs: { 'I0.0': true }, scans: 5, dtMs: 100, expectOutputs: { 'Q0.0': false } },
      { description: 'Enable ON for another 600 ms → Fan ON', setInputs: { 'I0.0': true }, scans: 6, dtMs: 100, expectOutputs: { 'Q0.0': true } },
      { description: 'Enable OFF → Fan immediately OFF', setInputs: { 'I0.0': false }, scans: 1, dtMs: 100, expectOutputs: { 'Q0.0': false } },
    ],
  },
  {
    id: 'ch-st-pump',
    title: 'Tank Hysteresis Controller',
    language: 'st',
    difficulty: 'Beginner',
    plantScene: 'tank',
    objective: 'Turn Pump (%QX0.0) ON when Low Switch (%IX0.0) is TRUE, keep it ON when both are FALSE, turn it OFF when High Switch (%IX0.1) is TRUE.',
    hint: 'Use IF LowSw THEN Pump := TRUE; ELSIF HighSw THEN Pump := FALSE; END_IF;',
    inputLabels: { 'I0.0': 'Low Switch', 'I0.1': 'High Switch' },
    outputLabels: { 'Q0.0': 'Fill Pump' },
    starterSt: `PROGRAM TankChallenge
  VAR
    LowSw  AT %IX0.0 : BOOL;
    HighSw AT %IX0.1 : BOOL;
    Pump   AT %QX0.0 : BOOL;
  END_VAR

  (* Write your hysteresis pump logic here *)
  
END_PROGRAM
`,
    steps: [
      { description: 'Low triggered → Pump ON', setInputs: { 'I0.0': true, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': true } },
      { description: 'Mid-level (both FALSE) → Pump stays ON', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': true } },
      { description: 'High reached → Pump OFF', setInputs: { 'I0.0': false, 'I0.1': true }, scans: 2, expectOutputs: { 'Q0.0': false } },
      { description: 'Mid-level again → Pump stays OFF', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': false } },
    ],
  },
  {
    id: 'ch-st-interlock',
    title: 'Forward / Reverse Interlock',
    language: 'st',
    difficulty: 'Intermediate',
    plantScene: 'motor',
    objective: 'Drive Forward (%QX0.0) when I0.0 is TRUE and Reverse (%QX0.1) when I0.1 is TRUE, but NEVER allow both outputs ON simultaneously (if both pressed, force both OFF).',
    hint: 'Check IF FwdCmd AND RevCmd THEN ... ELSIF FwdCmd THEN ... ELSIF RevCmd THEN ... ELSE ... END_IF;',
    inputLabels: { 'I0.0': 'Forward Cmd', 'I0.1': 'Reverse Cmd' },
    outputLabels: { 'Q0.0': 'Forward', 'Q0.1': 'Reverse' },
    starterSt: `PROGRAM FwdRevInterlock
  VAR
    FwdCmd AT %IX0.0 : BOOL;
    RevCmd AT %IX0.1 : BOOL;
    FwdOut AT %QX0.0 : BOOL;
    RevOut AT %QX0.1 : BOOL;
  END_VAR

  (* Ensure both outputs can never energize together *)
  
END_PROGRAM
`,
    steps: [
      { description: 'Forward only → Q0.0 ON, Q0.1 OFF', setInputs: { 'I0.0': true, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': true, 'Q0.1': false } },
      { description: 'Both pressed → Both OFF (safe)', setInputs: { 'I0.0': true, 'I0.1': true }, scans: 2, expectOutputs: { 'Q0.0': false, 'Q0.1': false } },
      { description: 'Reverse only → Q0.0 OFF, Q0.1 ON', setInputs: { 'I0.0': false, 'I0.1': true }, scans: 2, expectOutputs: { 'Q0.0': false, 'Q0.1': true } },
      { description: 'Neither pressed → Both OFF', setInputs: { 'I0.0': false, 'I0.1': false }, scans: 2, expectOutputs: { 'Q0.0': false, 'Q0.1': false } },
    ],
  },
  {
    id: 'ch-st-counter',
    title: 'Three-Part Pack Counter',
    language: 'st',
    difficulty: 'Intermediate',
    plantScene: 'conveyor',
    objective: 'Count rising edges on Sensor (%IX0.0). Once 3 parts are counted, set PackReady (%QX0.0) TRUE until Reset (%IX0.1) is pressed.',
    hint: 'Declare C1 : CTU; and call C1(CU := Sensor, R := ResetBtn, PV := 3); then PackReady := C1.Q;',
    inputLabels: { 'I0.0': 'Part Sensor', 'I0.1': 'Reset PB' },
    outputLabels: { 'Q0.0': 'Pack Ready' },
    starterSt: `PROGRAM PackCounter
  VAR
    Sensor    AT %IX0.0 : BOOL;
    ResetBtn  AT %IX0.1 : BOOL;
    PackReady AT %QX0.0 : BOOL;
    C1 : CTU;
  END_VAR

  (* Count 3 pulses before setting PackReady *)
  
END_PROGRAM
`,
    steps: [
      { description: 'Pulse 1', setInputs: { 'I0.0': true, 'I0.1': false }, scans: 1, expectOutputs: { 'Q0.0': false } },
      { description: 'Release 1', setInputs: { 'I0.0': false }, scans: 1, expectOutputs: { 'Q0.0': false } },
      { description: 'Pulse 2', setInputs: { 'I0.0': true }, scans: 1, expectOutputs: { 'Q0.0': false } },
      { description: 'Release 2', setInputs: { 'I0.0': false }, scans: 1, expectOutputs: { 'Q0.0': false } },
      { description: 'Pulse 3 → PackReady ON', setInputs: { 'I0.0': true }, scans: 1, expectOutputs: { 'Q0.0': true } },
      { description: 'Reset → PackReady OFF', setInputs: { 'I0.0': false, 'I0.1': true }, scans: 1, expectOutputs: { 'Q0.0': false } },
    ],
  },
];

export interface ChallengeVerificationResult {
  passed: boolean;
  stepResults: { description: string; passed: boolean; detail: string }[];
}

export function verifyLadderChallenge(
  challenge: PlcChallenge,
  rungs: LadderRung[],
): ChallengeVerificationResult {
  let mem = createInitialMemory();
  const stepResults: { description: string; passed: boolean; detail: string }[] = [];
  let allPassed = true;

  for (const step of challenge.steps) {
    if (step.setInputs) {
      for (const [k, v] of Object.entries(step.setInputs)) mem.inputs[k] = v;
    }
    if (step.setAnalogInputs) {
      for (const [k, v] of Object.entries(step.setAnalogInputs)) mem.analogInputs[k] = v;
    }
    const scans = step.scans ?? 1;
    const dtMs = step.dtMs ?? 50;
    let lastErrors: string[] = [];
    for (let i = 0; i < scans; i++) {
      const res = executeLadderScan(rungs, mem, dtMs);
      mem = res.memory;
      lastErrors = res.errors;
    }
    if (lastErrors.length > 0) {
      allPassed = false;
      stepResults.push({ description: step.description, passed: false, detail: lastErrors[0] });
      continue;
    }
    const failures: string[] = [];
    if (step.expectOutputs) {
      for (const [k, exp] of Object.entries(step.expectOutputs)) {
        const got = Boolean(mem.outputs[k]);
        if (got !== exp) failures.push(`${k}: expected ${exp ? 'ON' : 'OFF'}, got ${got ? 'ON' : 'OFF'}`);
      }
    }
    if (step.expectMemory) {
      for (const [k, exp] of Object.entries(step.expectMemory)) {
        const got = Boolean(mem.memory[k]);
        if (got !== exp) failures.push(`${k}: expected ${exp ? 'ON' : 'OFF'}, got ${got ? 'ON' : 'OFF'}`);
      }
    }
    if (failures.length > 0) allPassed = false;
    stepResults.push({
      description: step.description,
      passed: failures.length === 0,
      detail: failures.length === 0 ? 'OK' : failures.join('; '),
    });
  }

  return { passed: allPassed, stepResults };
}

export function verifyStChallenge(
  challenge: PlcChallenge,
  code: string,
): ChallengeVerificationResult {
  const parsed = parseSt(code);
  if (!parsed.ast || parsed.diagnostics.some((d) => d.severity === 'error')) {
    const first = parsed.diagnostics[0];
    return {
      passed: false,
      stepResults: [
        {
          description: 'Compile Structured Text',
          passed: false,
          detail: first ? `Line ${first.line}: ${first.message}` : 'Syntax error.',
        },
      ],
    };
  }

  let mem = createInitialMemory();
  let runtime = createStRuntime();
  const stepResults: { description: string; passed: boolean; detail: string }[] = [];
  let allPassed = true;

  for (const step of challenge.steps) {
    if (step.setInputs) {
      for (const [k, v] of Object.entries(step.setInputs)) mem.inputs[k] = v;
    }
    if (step.setAnalogInputs) {
      for (const [k, v] of Object.entries(step.setAnalogInputs)) mem.analogInputs[k] = v;
    }
    const scans = step.scans ?? 1;
    const dtMs = step.dtMs ?? 50;
    let errMsg = '';
    for (let i = 0; i < scans; i++) {
      const res = executeStScan(parsed.ast, mem, runtime, dtMs);
      mem = res.memory;
      runtime = res.runtime;
      if (res.diagnostics.length > 0) {
        errMsg = `Line ${res.diagnostics[0].line}: ${res.diagnostics[0].message}`;
        break;
      }
    }
    if (errMsg) {
      allPassed = false;
      stepResults.push({ description: step.description, passed: false, detail: errMsg });
      continue;
    }
    const failures: string[] = [];
    if (step.expectOutputs) {
      for (const [k, exp] of Object.entries(step.expectOutputs)) {
        const got = Boolean(mem.outputs[k]);
        if (got !== exp) failures.push(`${k}: expected ${exp ? 'ON' : 'OFF'}, got ${got ? 'ON' : 'OFF'}`);
      }
    }
    if (step.expectMemory) {
      for (const [k, exp] of Object.entries(step.expectMemory)) {
        const got = Boolean(mem.memory[k]);
        if (got !== exp) failures.push(`${k}: expected ${exp ? 'ON' : 'OFF'}, got ${got ? 'ON' : 'OFF'}`);
      }
    }
    if (failures.length > 0) allPassed = false;
    stepResults.push({
      description: step.description,
      passed: failures.length === 0,
      detail: failures.length === 0 ? 'OK' : failures.join('; '),
    });
  }

  return { passed: allPassed, stepResults };
}

export const LADDER_DOCS: InstructionDoc[] = [
  { code: 'NO', name: 'Normally Open Contact', category: 'Contacts', symbol: '—| |—', summary: 'Passes power when the addressed bit is TRUE (1).', example: 'I0.0 (Start PB)' },
  { code: 'NC', name: 'Normally Closed Contact', category: 'Contacts', symbol: '—|/|—', summary: 'Passes power when the addressed bit is FALSE (0).', example: 'I0.1 (Stop PB)' },
  { code: 'OUT', name: 'Output Coil', category: 'Coils', symbol: '—( )—', summary: 'Writes the rung power state (TRUE or FALSE) to a Q or M bit each scan.', example: 'Q0.0 (Motor M1)' },
  { code: 'SET', name: 'Set (Latch) Coil', category: 'Coils', symbol: '—(S)—', summary: 'Sets the addressed bit TRUE when energized; remains TRUE until reset.', example: 'M0.0 (Alarm Latch)' },
  { code: 'RST', name: 'Reset (Unlatch) Coil', category: 'Coils', symbol: '—(R)—', summary: 'Clears the addressed bit to FALSE when energized.', example: 'M0.0 (Acknowledge)' },
  { code: 'BRANCH', name: 'Parallel OR Branch', category: 'Branches', symbol: '├─┤', summary: 'Passes power when ANY parallel path evaluates TRUE. Essential for seal-in latching.', example: 'I0.0 OR Q0.0' },
  { code: 'TON', name: 'On-Delay Timer', category: 'Timers', symbol: '[TON]', summary: 'Waits for Preset (PT) ms after input becomes TRUE before setting Q TRUE.', example: 'T0, PT = 2000 ms → T0.Q' },
  { code: 'TOF', name: 'Off-Delay Timer', category: 'Timers', symbol: '[TOF]', summary: 'Turns Q TRUE immediately; keeps Q TRUE for PT ms after input turns FALSE.', example: 'T1, PT = 3000 ms → T1.Q' },
  { code: 'CTU', name: 'Count Up Counter', category: 'Counters', symbol: '[CTU]', summary: 'Increments CV on each rising edge. Q becomes TRUE when CV ≥ PV. Optional Reset bit.', example: 'C0, PV = 5, R = I0.3' },
  { code: 'CTD', name: 'Count Down Counter', category: 'Counters', symbol: '[CTD]', summary: 'Decrements CV from PV on each rising edge. Q becomes TRUE when CV ≤ 0.', example: 'C1, PV = 3, LD = I0.3' },
];

export const ST_DOCS: InstructionDoc[] = [
  { code: 'VAR', name: 'Variable Declaration & I/O Binding', category: 'Data Types', symbol: 'VAR ... END_VAR', summary: 'Declare BOOL, INT, DINT, REAL, TIME, or function blocks. Bind to virtual I/O via AT %IX0.0, %QX0.0, %MX0.0.', example: 'Motor AT %QX0.0 : BOOL;' },
  { code: 'BOOL/INT/REAL/TIME', name: 'Scalar Types', category: 'Data Types', symbol: 'T#2s', summary: 'BOOL (TRUE/FALSE), INT/DINT (integers), REAL (floating point), TIME (T#500ms, T#2s, T#1m).', example: 'Delay : TIME := T#1.5s;' },
  { code: 'IF', name: 'Conditional Branching', category: 'Control', symbol: 'IF ... END_IF;', summary: 'Executes statements based on boolean conditions with optional ELSIF and ELSE branches.', example: 'IF Start THEN Motor := TRUE; END_IF;' },
  { code: 'CASE', name: 'Multi-Way Selection', category: 'Control', symbol: 'CASE ... OF', summary: 'Matches an integer state or range (e.g. 1..3) to clean state-machine branches.', example: 'CASE State OF 0: Red := TRUE; END_CASE;' },
  { code: 'FOR / WHILE', name: 'Bounded Loops', category: 'Control', symbol: 'FOR i := 1 TO 5', summary: 'Repeats statements within a scan. Protected against infinite loops (10,000 iteration guard).', example: 'FOR i := 1 TO 4 DO Sum := Sum + i; END_FOR;' },
  { code: 'AND / OR / NOT', name: 'Logical & Comparison Ops', category: 'Operators', symbol: ':=  =  <>', summary: 'Use := for assignment, = for equality, <> for inequality. Supports AND, OR, XOR, NOT, +, -, *, /, MOD.', example: 'Q := (A OR Q) AND NOT B;' },
  { code: 'TON / TOF / TP', name: 'Timer Function Blocks', category: 'Timers', symbol: 'T1(IN:=..., PT:=...)', summary: 'Declare T1 : TON; and invoke with named arguments. Read T1.Q and T1.ET.', example: 'T1(IN := Run, PT := T#2s);' },
  { code: 'CTU / CTD', name: 'Counter Function Blocks', category: 'Counters', symbol: 'C1(CU:=..., PV:=...)', summary: 'Declare C1 : CTU; and pass CU, R, PV. Read C1.Q and C1.CV.', example: 'C1(CU := Sens, R := Rst, PV := 5);' },
  { code: 'FUNCTION', name: 'User Functions & FBs', category: 'Control', symbol: 'FUNCTION ...', summary: 'Define reusable FUNCTION and FUNCTION_BLOCK units plus built-ins ABS, MIN, MAX, SEL, LIMIT.', example: 'FUNCTION Clamp : INT ... END_FUNCTION' },
];

export function cloneRungs(rungs: LadderRung[]): LadderRung[] {
  return JSON.parse(JSON.stringify(rungs)) as LadderRung[];
}
