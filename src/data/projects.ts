import type { LadderRung } from '../plc/types';
import { LADDER_SAMPLES, ST_SAMPLES } from '../plc/samples';
import type { PlantSceneId } from '../utils/api';

export interface ProjectIoRow {
  address: string;
  direction: 'IN' | 'OUT';
  device: string;
  role: string;
}

export interface PracticalProject {
  id: string;
  number: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  plantScene: PlantSceneId;
  summary: string;
  workingPrinciple: string;
  controlLogic: string;
  ioTable: ProjectIoRow[];
  steps: string[];
  inputLabels: Record<string, string>;
  outputLabels: Record<string, string>;
  ladderRungs: LadderRung[];
  stCode: string;
}

const findLd = (id: string) => LADDER_SAMPLES.find((s) => s.id === id)!.rungs;
const findSt = (id: string) => ST_SAMPLES.find((s) => s.id === id)!.code;

export const PRACTICAL_PROJECTS: PracticalProject[] = [
  {
    id: 'proj-conveyor',
    number: '01',
    title: 'Automatic Conveyor Belt Control',
    difficulty: 'Intermediate',
    plantScene: 'conveyor',
    summary: 'Latched conveyor drive with proximity part detection, batch counting, and automatic diverter actuation.',
    workingPrinciple:
      'Pressing Start latches the conveyor motor via a seal-in branch. As parts pass the inductive proximity sensor, a rising-edge CTU counter tallies each item and triggers a brief diverter actuator pulse. Once the target batch of 5 parts is reached, the belt halts automatically and illuminates the Batch Full lamp until the operator presses Reset.',
    controlLogic:
      'Belt := (Start OR Belt) AND NOT Stop AND NOT BatchFull. CTU counts rising edges on PartSensor up to PV = 5, reset by ResetPB. Pusher runs when Belt is ON and PartSensor detects a part.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Start PB (NO)', role: 'Starts & latches conveyor' },
      { address: 'I0.1', direction: 'IN', device: 'Stop PB (NC logic)', role: 'Stops conveyor immediately' },
      { address: 'I0.2', direction: 'IN', device: 'Proximity Sensor', role: 'Detects passing part' },
      { address: 'I0.3', direction: 'IN', device: 'Reset PB (NO)', role: 'Resets batch counter to 0' },
      { address: 'Q0.0', direction: 'OUT', device: 'Belt Motor Contactor', role: 'Drives conveyor belt' },
      { address: 'Q0.1', direction: 'OUT', device: 'Pneumatic Pusher', role: 'Actuates diverter station' },
      { address: 'Q0.2', direction: 'OUT', device: 'Batch Full Lamp', role: 'Signals 5-part batch complete' },
    ],
    steps: [
      'Click Run Simulation and pulse Start Belt (I0.0) ON then OFF — the belt latches ON.',
      'Toggle Part Sensor (I0.2) ON and OFF repeatedly to simulate parts arriving and watch the pusher extend.',
      'Observe the counter CV increment on every rising edge until CV = 5.',
      'At 5 parts, Batch Full (Q0.2) lights up and the belt automatically stops.',
      'Pulse Reset Counter (I0.3) and restart the next batch.',
    ],
    inputLabels: { 'I0.0': 'Start Belt', 'I0.1': 'Stop Belt', 'I0.2': 'Part Sensor', 'I0.3': 'Reset Counter' },
    outputLabels: { 'Q0.0': 'Belt Motor', 'Q0.1': 'Pusher Actuator', 'Q0.2': 'Batch Full Lamp' },
    ladderRungs: findLd('ld-conveyor'),
    stCode: findSt('st-conveyor'),
  },
  {
    id: 'proj-traffic-light',
    number: '02',
    title: 'Traffic Light Automation',
    difficulty: 'Intermediate',
    plantScene: 'traffic',
    summary: 'Deterministic Red → Green → Yellow intersection controller using cascading timers in Ladder and a CASE state machine in ST.',
    workingPrinciple:
      'When System Enable (I0.0) is ON, the controller executes an endless sequence: Red (3.0 s) → Green (3.0 s) → Yellow (1.5 s) → Red. In Ladder Logic, three cascading TON timers partition the cycle window and reset at the end of Yellow. In Structured Text, a single TON drives an integer CASE state machine.',
    controlLogic:
      'Red active during [0, 3.0 s), Green during [3.0, 6.0 s), Yellow during [6.0, 7.5 s). Disabling I0.0 turns all lamps OFF and resets timers back to zero.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'System Enable Switch', role: 'Enables automatic signal cycle' },
      { address: 'Q0.0', direction: 'OUT', device: 'Red Signal Lamp', role: 'Stop phase (3.0 s)' },
      { address: 'Q0.1', direction: 'OUT', device: 'Yellow Signal Lamp', role: 'Caution transition (1.5 s)' },
      { address: 'Q0.2', direction: 'OUT', device: 'Green Signal Lamp', role: 'Proceed phase (3.0 s)' },
    ],
    steps: [
      'Start the simulator and switch System Enable (I0.0) ON.',
      'Watch Red (Q0.0) stay illuminated for 3 seconds while T_RED counts up.',
      'At 3.0 s, Green (Q0.2) energizes automatically for 3 seconds.',
      'At 6.0 s, Yellow (Q0.1) energizes for 1.5 seconds before cycling back to Red.',
      'Switch I0.0 OFF to verify all lamps reset cleanly.',
    ],
    inputLabels: { 'I0.0': 'System Enable' },
    outputLabels: { 'Q0.0': 'Red Light', 'Q0.1': 'Yellow Light', 'Q0.2': 'Green Light' },
    ladderRungs: findLd('ld-traffic-light'),
    stCode: findSt('st-traffic-light'),
  },
  {
    id: 'proj-water-level',
    number: '03',
    title: 'Automatic Water-Level Control',
    difficulty: 'Beginner',
    plantScene: 'tank',
    summary: 'Closed-loop hysteresis pump automation with Low/High level switches and emergency stop protection.',
    workingPrinciple:
      'Using a single float switch would make a pump chatter rapidly ON and OFF around the setpoint. Instead, two switches create a hysteresis deadband: the pump starts when the Low-Level switch triggers and remains latched ON as water rises through the middle band until the High-Level switch detects a full tank.',
    controlLogic:
      'Pump := (LowSw OR Pump) AND NOT HighSw AND NOT EStop. Separate indicator lamps mirror High (Full) and Low warning conditions.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Low-Level Float Switch', role: 'Triggers pump start' },
      { address: 'I0.1', direction: 'IN', device: 'High-Level Float Switch', role: 'Stops pump at full tank' },
      { address: 'I0.2', direction: 'IN', device: 'Emergency Stop', role: 'Immediately cuts pump power' },
      { address: 'Q0.0', direction: 'OUT', device: 'Fill Pump Motor', role: 'Pumps water into tank' },
      { address: 'Q0.1', direction: 'OUT', device: 'Tank Full Lamp', role: 'Indicates high level' },
      { address: 'Q0.2', direction: 'OUT', device: 'Low-Level Lamp', role: 'Indicates low level warning' },
    ],
    steps: [
      'Click Run Simulation and activate Low-Level Trigger (I0.0) — the Fill Pump starts.',
      'Turn I0.0 OFF to simulate water rising into the mid-band — the pump stays latched ON.',
      'Activate High-Level Full (I0.1) — the pump turns OFF and the Full Lamp illuminates.',
      'Test E-Stop (I0.2) while filling to confirm immediate shutdown.',
    ],
    inputLabels: { 'I0.0': 'Low-Level Trigger', 'I0.1': 'High-Level Full', 'I0.2': 'Emergency Stop' },
    outputLabels: { 'Q0.0': 'Fill Pump', 'Q0.1': 'Tank Full Lamp', 'Q0.2': 'Low Warning' },
    ladderRungs: findLd('ld-water-level'),
    stCode: findSt('st-water-level'),
  },
  {
    id: 'proj-three-phase-motor',
    number: '04',
    title: 'Three-Phase Motor Control (Fwd / Rev)',
    difficulty: 'Intermediate',
    plantScene: 'motor',
    summary: 'Interlocked Forward/Reverse three-phase starter with thermal overload protection and Stop priority.',
    workingPrinciple:
      'Reversing a three-phase AC induction motor swaps two supply phases using separate Forward and Reverse contactors. To prevent a catastrophic phase-to-phase short circuit, each contactor is cross-interlocked with an NC contact of the opposing contactor plus a common Stop pushbutton and overload trip.',
    controlLogic:
      'Fwd := (FwdPB OR Fwd) AND NOT Stop AND NOT OL AND NOT Rev. Rev := (RevPB OR Rev) AND NOT Stop AND NOT OL AND NOT Fwd. Fault := OL.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Forward PB', role: 'Commands clockwise rotation' },
      { address: 'I0.1', direction: 'IN', device: 'Stop PB', role: 'Stops motor in either direction' },
      { address: 'I0.2', direction: 'IN', device: 'Overload Relay', role: 'Trips motor on overcurrent' },
      { address: 'I0.3', direction: 'IN', device: 'Reverse PB', role: 'Commands counter-clockwise rotation' },
      { address: 'Q0.0', direction: 'OUT', device: 'Forward Contactor', role: 'Energizes FWD phases' },
      { address: 'Q0.1', direction: 'OUT', device: 'Reverse Contactor', role: 'Energizes REV phases' },
      { address: 'Q0.2', direction: 'OUT', device: 'Overload Fault Lamp', role: 'Indicates tripped relay' },
    ],
    steps: [
      'Pulse Forward PB (I0.0) ON/OFF — motor latches in Forward (Q0.0).',
      'Try pressing Reverse PB (I0.3) while Forward is running — the interlock blocks Q0.1.',
      'Press Stop PB (I0.1) to bring the motor to rest, then press Reverse PB (I0.3) — Q0.1 latches.',
      'Toggle Overload (I0.2) to verify immediate trip and Fault Lamp activation.',
    ],
    inputLabels: { 'I0.0': 'Forward PB', 'I0.1': 'Stop PB', 'I0.2': 'Overload Fault', 'I0.3': 'Reverse PB' },
    outputLabels: { 'Q0.0': 'Forward (CW)', 'Q0.1': 'Reverse (CCW)', 'Q0.2': 'Fault Lamp' },
    ladderRungs: [
      {
        id: 'r1',
        comment: 'Forward latched contactor interlocked against Reverse (Q0.1)',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Fwd PB' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'Fwd Seal' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop' } },
          { kind: 'element', element: { id: 'e4', type: 'NC', address: 'I0.2', label: 'Overload' } },
          { kind: 'element', element: { id: 'e5', type: 'NC', address: 'Q0.1', label: '!Rev Lock' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Forward' }],
      },
      {
        id: 'r2',
        comment: 'Reverse latched contactor interlocked against Forward (Q0.0)',
        nodes: [
          {
            kind: 'branch',
            id: 'b2',
            paths: [
              [{ id: 'e6', type: 'NO', address: 'I0.3', label: 'Rev PB' }],
              [{ id: 'e7', type: 'NO', address: 'Q0.1', label: 'Rev Seal' }],
            ],
          },
          { kind: 'element', element: { id: 'e8', type: 'NC', address: 'I0.1', label: 'Stop' } },
          { kind: 'element', element: { id: 'e9', type: 'NC', address: 'I0.2', label: 'Overload' } },
          { kind: 'element', element: { id: 'e10', type: 'NC', address: 'Q0.0', label: '!Fwd Lock' } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Reverse' }],
      },
      {
        id: 'r3',
        comment: 'Thermal overload fault indicator',
        nodes: [{ kind: 'element', element: { id: 'e11', type: 'NO', address: 'I0.2', label: 'Overload' } }],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.2', label: 'Fault Lamp' }],
      },
    ],
    stCode: `PROGRAM ThreePhaseFwdRev
  VAR
    FwdPB    AT %IX0.0 : BOOL;
    StopPB   AT %IX0.1 : BOOL;
    Overload AT %IX0.2 : BOOL;
    RevPB    AT %IX0.3 : BOOL;
    FwdOut   AT %QX0.0 : BOOL;
    RevOut   AT %QX0.1 : BOOL;
    Fault    AT %QX0.2 : BOOL;
  END_VAR

  FwdOut := (FwdPB OR FwdOut) AND NOT StopPB AND NOT Overload AND NOT RevOut;
  RevOut := (RevPB OR RevOut) AND NOT StopPB AND NOT Overload AND NOT FwdOut;
  Fault  := Overload;
END_PROGRAM
`,
  },
  {
    id: 'proj-bottle-filling',
    number: '05',
    title: 'Bottle Filling Automation',
    difficulty: 'Intermediate',
    plantScene: 'bottle',
    summary: 'Automated stop-fill-resume sequence: stops the belt under the nozzle, fills for 2.0 s, and advances the filled bottle.',
    workingPrinciple:
      'When System Start is active, the conveyor moves empty bottles toward the filling nozzle. The bottle-presence sensor halts the belt and opens the solenoid fill valve for 2.0 s (or until the Full sensor fires). When filling completes, the valve closes, the Fill Done lamp lights, and the belt resumes once the bottle clears.',
    controlLogic:
      'FillValve is active while BottleSensor AND Run AND NOT T_FILL.Q. Belt runs when Run AND NOT FillValve. T_FILL runs for 2000 ms while BottleSensor is present.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Start Line', role: 'Enables automatic filling line' },
      { address: 'I0.1', direction: 'IN', device: 'Stop Line', role: 'Halts conveyor and closes valve' },
      { address: 'I0.2', direction: 'IN', device: 'Bottle Sensor', role: 'Detects bottle beneath nozzle' },
      { address: 'Q0.0', direction: 'OUT', device: 'Conveyor Belt', role: 'Advances bottles along line' },
      { address: 'Q0.1', direction: 'OUT', device: 'Fill Solenoid Valve', role: 'Dispenses liquid for 2.0 s' },
      { address: 'Q0.2', direction: 'OUT', device: 'Fill Complete Lamp', role: 'Indicates bottle is full' },
    ],
    steps: [
      'Pulse Start Line (I0.0) ON/OFF — the conveyor starts moving empty bottles.',
      'Turn Bottle Sensor (I0.2) ON — conveyor stops immediately and the Fill Valve (Q0.1) opens.',
      'Wait 2.0 seconds — the valve closes automatically and Fill Complete (Q0.2) lights up while the belt resumes.',
      'Turn Bottle Sensor (I0.2) OFF as the filled bottle exits to reset the timer for the next bottle.',
    ],
    inputLabels: { 'I0.0': 'Start Line', 'I0.1': 'Stop Line', 'I0.2': 'Bottle Sensor' },
    outputLabels: { 'Q0.0': 'Conveyor Belt', 'Q0.1': 'Fill Valve', 'Q0.2': 'Fill Done Lamp' },
    ladderRungs: [
      {
        id: 'r1',
        comment: 'Latch line run mode',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' }],
              [{ id: 'e2', type: 'NO', address: 'M0.0', label: 'Run Latch' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'M0.0', label: 'Line Run' }],
      },
      {
        id: 'r2',
        comment: '2.0 s fill timer while bottle is positioned under nozzle',
        nodes: [
          { kind: 'element', element: { id: 'e4', type: 'NO', address: 'M0.0', label: 'Line Run' } },
          { kind: 'element', element: { id: 'e5', type: 'NO', address: 'I0.2', label: 'Bottle' } },
          { kind: 'element', element: { id: 't1', type: 'TON', address: 'T_FILL', label: 'Fill 2s', presetMs: 2000 } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.2', label: 'Fill Done' }],
      },
      {
        id: 'r3',
        comment: 'Open solenoid fill valve while bottle present and not yet done',
        nodes: [
          { kind: 'element', element: { id: 'e6', type: 'NO', address: 'M0.0', label: 'Line Run' } },
          { kind: 'element', element: { id: 'e7', type: 'NO', address: 'I0.2', label: 'Bottle' } },
          { kind: 'element', element: { id: 'e8', type: 'NC', address: 'T_FILL.Q', label: '!Done' } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.1', label: 'Fill Valve' }],
      },
      {
        id: 'r4',
        comment: 'Run conveyor whenever line is active and not filling',
        nodes: [
          { kind: 'element', element: { id: 'e9', type: 'NO', address: 'M0.0', label: 'Line Run' } },
          { kind: 'element', element: { id: 'e10', type: 'NC', address: 'Q0.1', label: '!Filling' } },
        ],
        outputs: [{ id: 'o4', type: 'OUT', address: 'Q0.0', label: 'Belt' }],
      },
    ],
    stCode: `PROGRAM BottleFiller
  VAR
    StartPB AT %IX0.0 : BOOL;
    StopPB  AT %IX0.1 : BOOL;
    Bottle  AT %IX0.2 : BOOL;
    Belt    AT %QX0.0 : BOOL;
    Valve   AT %QX0.1 : BOOL;
    Done    AT %QX0.2 : BOOL;
    LineRun : BOOL := FALSE;
    T_Fill  : TON;
  END_VAR

  LineRun := (StartPB OR LineRun) AND NOT StopPB;
  T_Fill(IN := LineRun AND Bottle, PT := T#2s);
  Done  := T_Fill.Q;
  Valve := LineRun AND Bottle AND NOT T_Fill.Q;
  Belt  := LineRun AND NOT Valve;
END_PROGRAM
`,
  },
  {
    id: 'proj-sorting',
    number: '06',
    title: 'Automatic Sorting System',
    difficulty: 'Intermediate',
    plantScene: 'sorter',
    summary: 'Dual-sensor material sorting using an inductive sensor (metal) and photoelectric sensor (non-metal) with separate diverter gates.',
    workingPrinciple:
      'Parts travel down the main sorting belt. A photoelectric sensor detects every arriving item, while an inductive sensor triggers only on metallic parts. If both fire, the Metal Diverter (Q0.1) pushes the item into Bin A; if only the photoelectric sensor fires, the Non-Metal Diverter (Q0.2) routes it to Bin B.',
    controlLogic:
      'MetalGate := Belt AND PartSens AND MetalSens. PlasticGate := Belt AND PartSens AND NOT MetalSens.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Start Sorter', role: 'Enables sorting conveyor' },
      { address: 'I0.1', direction: 'IN', device: 'Stop Sorter', role: 'Stops conveyor & retracts gates' },
      { address: 'I0.2', direction: 'IN', device: 'Photo Sensor', role: 'Detects any part' },
      { address: 'I0.3', direction: 'IN', device: 'Inductive Sensor', role: 'Detects metallic parts only' },
      { address: 'Q0.0', direction: 'OUT', device: 'Main Conveyor', role: 'Feeds parts past sensors' },
      { address: 'Q0.1', direction: 'OUT', device: 'Metal Diverter (Bin A)', role: 'Pushes metal parts' },
      { address: 'Q0.2', direction: 'OUT', device: 'Non-Metal Diverter (Bin B)', role: 'Pushes plastic/box parts' },
    ],
    steps: [
      'Start the sorter belt with I0.0.',
      'Turn Photo Sensor (I0.2) ON alone — Non-Metal Diverter (Q0.2) activates for Bin B.',
      'Turn both Photo (I0.2) and Inductive (I0.3) ON — Metal Diverter (Q0.1) activates for Bin A.',
      'Press Stop (I0.1) to confirm both diverters retract safely.',
    ],
    inputLabels: { 'I0.0': 'Start Sorter', 'I0.1': 'Stop Sorter', 'I0.2': 'Photo Sensor', 'I0.3': 'Metal Sensor' },
    outputLabels: { 'Q0.0': 'Sorter Belt', 'Q0.1': 'Metal Gate (A)', 'Q0.2': 'Plastic Gate (B)' },
    ladderRungs: [
      {
        id: 'r1',
        comment: 'Latch main sorting belt',
        nodes: [
          {
            kind: 'branch',
            id: 'b1',
            paths: [
              [{ id: 'e1', type: 'NO', address: 'I0.0', label: 'Start' }],
              [{ id: 'e2', type: 'NO', address: 'Q0.0', label: 'Belt Seal' }],
            ],
          },
          { kind: 'element', element: { id: 'e3', type: 'NC', address: 'I0.1', label: 'Stop' } },
        ],
        outputs: [{ id: 'o1', type: 'OUT', address: 'Q0.0', label: 'Belt' }],
      },
      {
        id: 'r2',
        comment: 'Divert metallic parts to Bin A',
        nodes: [
          { kind: 'element', element: { id: 'e4', type: 'NO', address: 'Q0.0', label: 'Belt Run' } },
          { kind: 'element', element: { id: 'e5', type: 'NO', address: 'I0.2', label: 'Photo' } },
          { kind: 'element', element: { id: 'e6', type: 'NO', address: 'I0.3', label: 'Metal' } },
        ],
        outputs: [{ id: 'o2', type: 'OUT', address: 'Q0.1', label: 'Metal Gate' }],
      },
      {
        id: 'r3',
        comment: 'Divert non-metallic parts to Bin B',
        nodes: [
          { kind: 'element', element: { id: 'e7', type: 'NO', address: 'Q0.0', label: 'Belt Run' } },
          { kind: 'element', element: { id: 'e8', type: 'NO', address: 'I0.2', label: 'Photo' } },
          { kind: 'element', element: { id: 'e9', type: 'NC', address: 'I0.3', label: '!Metal' } },
        ],
        outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.2', label: 'Plastic Gate' }],
      },
    ],
    stCode: `PROGRAM MaterialSorter
  VAR
    StartPB   AT %IX0.0 : BOOL;
    StopPB    AT %IX0.1 : BOOL;
    PhotoSens AT %IX0.2 : BOOL;
    MetalSens AT %IX0.3 : BOOL;
    Belt      AT %QX0.0 : BOOL;
    MetalGate AT %QX0.1 : BOOL;
    OtherGate AT %QX0.2 : BOOL;
    MetalCnt  : CTU;
    OtherCnt  : CTU;
  END_VAR

  Belt := (StartPB OR Belt) AND NOT StopPB;
  MetalGate := Belt AND PhotoSens AND MetalSens;
  OtherGate := Belt AND PhotoSens AND NOT MetalSens;

  MetalCnt(CU := MetalGate, R := StopPB, PV := 100);
  OtherCnt(CU := OtherGate, R := StopPB, PV := 100);
END_PROGRAM
`,
  },
  {
    id: 'proj-tank-monitoring',
    number: '07',
    title: 'Industrial Tank Level Monitoring',
    difficulty: 'Advanced',
    plantScene: 'tank',
    summary: 'Multi-threshold level supervision with analog input scaling (IW0), pump control, high-high alarm, and drain interlock.',
    workingPrinciple:
      'An analog ultrasonic level transmitter feeds 0–1000 counts into IW0 (representing 0–100%). The ST controller scales IW0 to percentage, starts the fill pump below 25%, stops at 80%, raises a High-High overflow alarm above 90%, and raises a Low-Low dry-run alarm below 15%.',
    controlLogic:
      'LevelPct := IW0 / 10. Auto pump engages when LevelPct <= 25 and disengages when LevelPct >= 80 (blocked by E-Stop or Drain). Alarms flag >= 90 and <= 15.',
    ioTable: [
      { address: 'IW0', direction: 'IN', device: 'Level Transmitter', role: '0–1000 raw (0–100%)' },
      { address: 'I0.0', direction: 'IN', device: 'Auto Mode Enable', role: 'Enables automatic pump' },
      { address: 'I0.2', direction: 'IN', device: 'Emergency Stop', role: 'Stops pump immediately' },
      { address: 'I0.3', direction: 'IN', device: 'Drain Open Switch', role: 'Interlocks pump while draining' },
      { address: 'Q0.0', direction: 'OUT', device: 'Supply Pump', role: 'Refills tank' },
      { address: 'Q0.1', direction: 'OUT', device: 'High-High Alarm', role: 'Active at ≥ 90%' },
      { address: 'Q0.2', direction: 'OUT', device: 'Low-Low Alarm', role: 'Active at ≤ 15%' },
    ],
    steps: [
      'Open this project in the Structured Text IDE to adjust the analog IW0 slider (0–1000).',
      'Enable Auto Mode (I0.0) and lower IW0 below 250 — Supply Pump (Q0.0) turns ON.',
      'Drop IW0 below 150 — Low-Low Alarm (Q0.2) fires.',
      'Raise IW0 above 800 — Supply Pump stops; above 900, High-High Alarm (Q0.1) fires.',
    ],
    inputLabels: { 'I0.0': 'Auto Enable', 'I0.2': 'E-Stop', 'I0.3': 'Drain Interlock' },
    outputLabels: { 'Q0.0': 'Supply Pump', 'Q0.1': 'High-High Alarm', 'Q0.2': 'Low-Low Alarm' },
    ladderRungs: findLd('ld-water-level'),
    stCode: `PROGRAM TankLevelMonitor
  VAR
    RawLevel  AT %IW0   : INT;
    AutoMode  AT %IX0.0 : BOOL;
    EStop     AT %IX0.2 : BOOL;
    DrainOpen AT %IX0.3 : BOOL;
    Pump      AT %QX0.0 : BOOL;
    HighAlarm AT %QX0.1 : BOOL;
    LowAlarm  AT %QX0.2 : BOOL;
    LevelPct  : REAL := 0.0;
  END_VAR

  LevelPct := LIMIT(0.0, INT_TO_REAL(RawLevel) / 10.0, 100.0);

  IF EStop OR DrainOpen OR NOT AutoMode THEN
    Pump := FALSE;
  ELSIF LevelPct <= 25.0 THEN
    Pump := TRUE;
  ELSIF LevelPct >= 80.0 THEN
    Pump := FALSE;
  END_IF;

  HighAlarm := LevelPct >= 90.0;
  LowAlarm  := LevelPct <= 15.0;
END_PROGRAM
`,
  },
  {
    id: 'proj-sequential-motors',
    number: '08',
    title: 'Sequential Motor Operation',
    difficulty: 'Intermediate',
    plantScene: 'sequence',
    summary: 'Staggered three-motor startup (0 s → 2 s → 4 s) to reduce starting inrush current and prevent belt pile-ups.',
    workingPrinciple:
      'Industrial processing lines rarely start heavy motors simultaneously. Pressing Master Start latches Motor 1 immediately. Two cascaded TON timers energize Motor 2 after 2.0 seconds and Motor 3 after another 2.0 seconds. Pressing Master Stop drops all three motors and resets both delay timers.',
    controlLogic:
      'M1 := (Start OR M1) AND NOT Stop. T_M2(IN := M1, PT := 2s) → M2. T_M3(IN := M2, PT := 2s) → M3.',
    ioTable: [
      { address: 'I0.0', direction: 'IN', device: 'Master Start PB', role: 'Starts 3-motor sequence' },
      { address: 'I0.1', direction: 'IN', device: 'Master Stop PB', role: 'Stops all three motors' },
      { address: 'Q0.0', direction: 'OUT', device: 'Motor 1 (Stage 1)', role: 'Starts at t = 0 s' },
      { address: 'Q0.1', direction: 'OUT', device: 'Motor 2 (Stage 2)', role: 'Starts at t = 2 s' },
      { address: 'Q0.2', direction: 'OUT', device: 'Motor 3 (Stage 3)', role: 'Starts at t = 4 s' },
    ],
    steps: [
      'Click Run Simulation and pulse Master Start (I0.0) ON then OFF.',
      'Motor 1 (Q0.0) starts spinning immediately.',
      'After 2.0 seconds, Motor 2 (Q0.1) energizes automatically.',
      'After 4.0 seconds total, Motor 3 (Q0.2) energizes automatically.',
      'Pulse Master Stop (I0.1) — all three motors stop simultaneously.',
    ],
    inputLabels: { 'I0.0': 'Master Start PB', 'I0.1': 'Master Stop PB' },
    outputLabels: { 'Q0.0': 'Motor 1', 'Q0.1': 'Motor 2', 'Q0.2': 'Motor 3' },
    ladderRungs: findLd('ld-sequential-motors'),
    stCode: findSt('st-sequential-motors'),
  },
];
