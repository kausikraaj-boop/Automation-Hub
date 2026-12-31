import type { PlantSceneId } from '../utils/api';

export type PlcRunState = 'STOP' | 'RUN' | 'ERROR';

export interface TimerState {
  type: 'TON' | 'TOF' | 'TP';
  in: boolean;
  prevIn: boolean;
  q: boolean;
  et: number; // ms elapsed
  pt: number; // ms preset
  running: boolean;
}

export interface CounterState {
  type: 'CTU' | 'CTD';
  cu: boolean;
  prevCu: boolean;
  cd: boolean;
  prevCd: boolean;
  r: boolean;
  ld: boolean;
  q: boolean;
  cv: number;
  pv: number;
}

export interface PlcMemory {
  inputs: Record<string, boolean>;
  outputs: Record<string, boolean>;
  memory: Record<string, boolean>;
  analogInputs: Record<string, number>;
  analogOutputs: Record<string, number>;
  timers: Record<string, TimerState>;
  counters: Record<string, CounterState>;
  vars: Record<string, boolean | number>;
  scanCount: number;
  elapsedMs: number;
  lastScanDurationMs: number;
}

export type LadderInstructionType =
  | 'NO'
  | 'NC'
  | 'OUT'
  | 'SET'
  | 'RST'
  | 'TON'
  | 'TOF'
  | 'CTU'
  | 'CTD';

export interface LadderElement {
  id: string;
  type: LadderInstructionType;
  address: string;
  label?: string;
  presetMs?: number;
  presetValue?: number;
  resetAddress?: string;
}

export type LadderNode =
  | { kind: 'element'; element: LadderElement }
  | { kind: 'branch'; id: string; paths: LadderElement[][] };

export interface LadderRung {
  id: string;
  comment: string;
  nodes: LadderNode[];
  outputs: LadderElement[];
}

export interface LadderEvalResult {
  memory: PlcMemory;
  energizedElements: Set<string>;
  energizedPaths: Set<string>; // `${branchId}:${pathIndex}`
  energizedRungs: Set<string>;
  errors: string[];
}

export interface PlcDiagnostic {
  line: number;
  column: number;
  endColumn?: number;
  message: string;
  severity: 'error' | 'warning';
}

export interface PlcLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface LadderSampleProgram {
  id: string;
  name: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  plantScene: PlantSceneId;
  inputLabels: Record<string, string>;
  outputLabels: Record<string, string>;
  rungs: LadderRung[];
}

export interface StSampleProgram {
  id: string;
  name: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  plantScene: PlantSceneId;
  inputLabels: Record<string, string>;
  outputLabels: Record<string, string>;
  code: string;
}

export interface ChallengeStep {
  description: string;
  setInputs?: Record<string, boolean>;
  setAnalogInputs?: Record<string, number>;
  scans?: number;
  dtMs?: number;
  expectOutputs?: Record<string, boolean>;
  expectMemory?: Record<string, boolean>;
}

export interface PlcChallenge {
  id: string;
  title: string;
  language: 'ladder' | 'st';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  plantScene: PlantSceneId;
  objective: string;
  hint: string;
  inputLabels: Record<string, string>;
  outputLabels: Record<string, string>;
  starterLadder?: LadderRung[];
  starterSt?: string;
  steps: ChallengeStep[];
}

export interface InstructionDoc {
  code: string;
  name: string;
  category: 'Contacts' | 'Coils' | 'Timers' | 'Counters' | 'Branches' | 'Control' | 'Operators' | 'Data Types';
  symbol: string;
  summary: string;
  example: string;
}
