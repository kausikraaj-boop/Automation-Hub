import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  AlignLeft,
  BookOpen,
  CheckCircle2,
  Cpu,
  FolderOpen,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Square,
  StepForward,
  Terminal,
  Trophy,
  X,
} from 'lucide-react';
import {
  createInitialMemory,
  DIGITAL_INPUT_ADDRESSES,
  DIGITAL_OUTPUT_ADDRESSES,
} from '../plc/ladderEngine';
import { parseSt, type StProgramAst } from '../plc/stParser';
import { createStRuntime, executeStScan, type StRuntimeState } from '../plc/stInterpreter';
import { formatStCode } from '../plc/stFormatter';
import {
  PLC_CHALLENGES,
  ST_DOCS,
  ST_SAMPLES,
  verifyStChallenge,
  type ChallengeVerificationResult,
} from '../plc/samples';
import type { PlcDiagnostic, PlcLogEntry, PlcMemory, PlcRunState } from '../plc/types';
import { useAuth } from '../context/AuthContext';
import type { PlantSceneId } from '../utils/api';
import { StCodeEditor } from '../components/StCodeEditor';
import { PLANT_SCENE_OPTIONS, VirtualPlantViewer } from '../components/VirtualPlantViewer';

const SCAN_INTERVAL_MS = 100;
const SCAN_DT_MS = 100;

interface StLocationState {
  sampleId?: string;
  savedProgramId?: string;
  customCode?: string;
  programName?: string;
  plantScene?: PlantSceneId;
  inputLabels?: Record<string, string>;
  outputLabels?: Record<string, string>;
}

const uid = (p = 'st') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

const STARTER_ST = `PROGRAM Main
  VAR
    Start AT %IX0.0 : BOOL;
    Stop  AT %IX0.1 : BOOL;
    Motor AT %QX0.0 : BOOL;
  END_VAR

  Motor := (Start OR Motor) AND NOT Stop;
END_PROGRAM
`;

export const StructuredTextIdePage: React.FC = () => {
  const location = useLocation();
  const navState = (location.state ?? {}) as StLocationState;
  const { savedPrograms, saveProgram, progress, markChallengeComplete, user } = useAuth();

  const defaultSample = ST_SAMPLES[1]; // Motor Latching
  const [programId, setProgramId] = useState<string | undefined>(undefined);
  const [programName, setProgramName] = useState<string>(defaultSample.name);
  const [plantScene, setPlantScene] = useState<PlantSceneId>(defaultSample.plantScene);
  const [inputLabels, setInputLabels] = useState<Record<string, string>>(defaultSample.inputLabels);
  const [outputLabels, setOutputLabels] = useState<Record<string, string>>(defaultSample.outputLabels);
  const [code, setCode] = useState<string>(defaultSample.code);
  const [lastSavedOrSampleCode, setLastSavedOrSampleCode] = useState<string>(defaultSample.code);

  const [runState, setRunState] = useState<PlcRunState>('STOP');
  const [memory, setMemory] = useState<PlcMemory>(() => createInitialMemory());
  const [diagnostics, setDiagnostics] = useState<PlcDiagnostic[]>([]);
  const [logs, setLogs] = useState<PlcLogEntry[]>([
    {
      id: uid('log'),
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      message: 'Virtual PLC ready (IEC 61131-3 Structured Text IDE). Click Validate or Run.',
    },
  ]);

  const [bottomTab, setBottomTab] = useState<'console' | 'problems' | 'challenges' | 'docs'>('console');
  const [fullScreen, setFullScreen] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const stChallenges = useMemo(() => PLC_CHALLENGES.filter((c) => c.language === 'st'), []);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(stChallenges[0].id);
  const [challengeResult, setChallengeResult] = useState<ChallengeVerificationResult | null>(null);

  const memoryRef = useRef<PlcMemory>(memory);
  memoryRef.current = memory;
  const runtimeRef = useRef<StRuntimeState>(createStRuntime());
  const astRef = useRef<StProgramAst | null>(null);
  const codeRef = useRef<string>(code);
  codeRef.current = code;

  const pushLog = useCallback((level: PlcLogEntry['level'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-90),
      { id: uid('log'), timestamp: new Date().toLocaleTimeString(), level, message },
    ]);
  }, []);

  const resetSim = useCallback(() => {
    const fresh = createInitialMemory();
    memoryRef.current = fresh;
    runtimeRef.current = createStRuntime();
    setMemory(fresh);
  }, []);

  const loadSampleById = useCallback(
    (id: string) => {
      const sample = ST_SAMPLES.find((s) => s.id === id);
      if (!sample) return;
      setRunState('STOP');
      setProgramId(undefined);
      setProgramName(sample.name);
      setPlantScene(sample.plantScene);
      setInputLabels(sample.inputLabels);
      setOutputLabels(sample.outputLabels);
      setCode(sample.code);
      setLastSavedOrSampleCode(sample.code);
      setDiagnostics([]);
      astRef.current = null;
      resetSim();
      pushLog('info', `Loaded sample "${sample.name}".`);
    },
    [pushLog, resetSim],
  );

  useEffect(() => {
    if (navState.sampleId) {
      loadSampleById(navState.sampleId);
    } else if (navState.savedProgramId) {
      const found = savedPrograms.find((p) => p.id === navState.savedProgramId && p.language === 'st');
      if (found) {
        setRunState('STOP');
        setProgramId(found.id);
        setProgramName(found.name);
        setPlantScene(found.plantScene);
        setCode(found.content);
        setLastSavedOrSampleCode(found.content);
        setDiagnostics([]);
        astRef.current = null;
        resetSim();
        pushLog('info', `Opened saved program "${found.name}".`);
      }
    } else if (navState.customCode) {
      setRunState('STOP');
      setProgramId(undefined);
      setProgramName(navState.programName ?? 'Project Program');
      setPlantScene(navState.plantScene ?? 'motor');
      if (navState.inputLabels) setInputLabels(navState.inputLabels);
      if (navState.outputLabels) setOutputLabels(navState.outputLabels);
      setCode(navState.customCode);
      setLastSavedOrSampleCode(navState.customCode);
      setDiagnostics([]);
      astRef.current = null;
      resetSim();
      pushLog('info', `Loaded project "${navState.programName ?? 'Project Program'}" into ST IDE.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // Live debounced syntax validation while editing
  useEffect(() => {
    const handle = window.setTimeout(() => {
      const parsed = parseSt(code);
      setDiagnostics(parsed.diagnostics);
      if (parsed.ast && runState === 'RUN') {
        astRef.current = parsed.ast;
      }
    }, 280);
    return () => window.clearTimeout(handle);
  }, [code, runState]);

  const compileCurrent = useCallback((): StProgramAst | null => {
    const parsed = parseSt(codeRef.current);
    setDiagnostics(parsed.diagnostics);
    if (!parsed.ast || parsed.diagnostics.some((d) => d.severity === 'error')) {
      const first = parsed.diagnostics[0];
      pushLog('error', first ? `Syntax error at line ${first.line}, col ${first.column}: ${first.message}` : 'Syntax error.');
      setBottomTab('problems');
      return null;
    }
    astRef.current = parsed.ast;
    return parsed.ast;
  }, [pushLog]);

  const runSingleScan = useCallback(() => {
    let ast = astRef.current;
    if (!ast) {
      ast = compileCurrent();
      if (!ast) {
        setRunState('ERROR');
        return;
      }
    }
    const res = executeStScan(ast, memoryRef.current, runtimeRef.current, SCAN_DT_MS);
    memoryRef.current = res.memory;
    runtimeRef.current = res.runtime;
    setMemory(res.memory);
    if (res.diagnostics.length > 0) {
      setDiagnostics(res.diagnostics);
      setRunState('ERROR');
      setBottomTab('problems');
      const d = res.diagnostics[0];
      pushLog('error', `Runtime error at line ${d.line}: ${d.message}`);
    }
  }, [compileCurrent, pushLog]);

  useEffect(() => {
    if (runState !== 'RUN') return;
    runSingleScan();
    const timer = window.setInterval(runSingleScan, SCAN_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [runState, runSingleScan]);

  const handleRunToggle = () => {
    if (runState === 'RUN') {
      setRunState('STOP');
      pushLog('info', 'PLC stopped.');
      return;
    }
    const ast = compileCurrent();
    if (!ast) {
      setRunState('ERROR');
      return;
    }
    runtimeRef.current = createStRuntime();
    setRunState('RUN');
    pushLog('success', `Compiled "${ast.programName}" — PLC switched to RUN mode.`);
  };

  const handleValidate = () => {
    const ast = compileCurrent();
    if (ast) {
      pushLog('success', `Validation passed for "${ast.programName}" (0 errors).`);
    }
  };

  const handleFormat = () => {
    const formatted = formatStCode(code);
    setCode(formatted);
    pushLog('info', 'Formatted Structured Text code.');
  };

  const handleSave = async () => {
    try {
      const saved = await saveProgram({
        id: programId,
        name: programName.trim() || 'Untitled ST',
        language: 'st',
        description: `${code.split('\n').length} lines Structured Text program`,
        plantScene,
        content: code,
      });
      setProgramId(saved.id);
      setLastSavedOrSampleCode(code);
      setSaveStatus(user ? 'Saved to account' : 'Saved locally');
      pushLog('success', `Saved "${saved.name}" (${user ? 'account' : 'local browser'}).`);
      window.setTimeout(() => setSaveStatus(null), 2500);
    } catch (err) {
      pushLog('error', err instanceof Error ? err.message : 'Failed to save program.');
    }
  };

  const toggleInput = useCallback((addr: string) => {
    setMemory((prev) => {
      const next = { ...prev, inputs: { ...prev.inputs, [addr]: !prev.inputs[addr] } };
      memoryRef.current = next;
      return next;
    });
  }, []);

  const setInputLevel = useCallback((addr: string, val: boolean) => {
    setMemory((prev) => {
      const next = { ...prev, inputs: { ...prev.inputs, [addr]: val } };
      memoryRef.current = next;
      return next;
    });
  }, []);

  const setAnalogIw0 = (val: number) => {
    setMemory((prev) => {
      const next = { ...prev, analogInputs: { ...prev.analogInputs, IW0: val } };
      memoryRef.current = next;
      return next;
    });
  };

  const activeChallenge = stChallenges.find((c) => c.id === activeChallengeId) ?? stChallenges[0];
  const savedStPrograms = useMemo(() => savedPrograms.filter((p) => p.language === 'st'), [savedPrograms]);

  const handleVerifyChallenge = async () => {
    const res = verifyStChallenge(activeChallenge, code);
    setChallengeResult(res);
    if (res.passed) {
      await markChallengeComplete(activeChallenge.id);
      pushLog('success', `Challenge passed: "${activeChallenge.title}"!`);
    } else {
      pushLog('warning', `Challenge "${activeChallenge.title}" has failing checks.`);
    }
  };

  return (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#07080A]'
          : 'relative z-10 flex min-h-[calc(100vh-4rem)] flex-col bg-[#07080A] lg:h-[calc(100vh-4rem)] lg:overflow-hidden'
      }
    >
      {/* TOP TOOLBAR */}
      <div className="flex shrink-0 flex-wrap xl:flex-nowrap items-center justify-between gap-1.5 border-b border-[#22262F] bg-[#111318] px-3 py-2 sm:px-4">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 min-w-0">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF9F1C] whitespace-nowrap">
            ST IDE
          </span>
          <input
            type="text"
            value={programName}
            onChange={(e) => setProgramName(e.target.value)}
            aria-label="Program name"
            className="w-36 sm:w-44 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs font-semibold text-[#F4F7FB] focus:border-[#FF9F1C] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setRunState('STOP');
              setProgramId(undefined);
              setProgramName('Untitled ST');
              setCode(STARTER_ST);
              setLastSavedOrSampleCode(STARTER_ST);
              resetSim();
            }}
            className="rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap"
          >
            New
          </button>
          <button type="button" onClick={() => setOpenModal(true)} className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap">
            <FolderOpen className="h-3.5 w-3.5" /> Open
          </button>
          <button type="button" onClick={handleSave} className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] hover:border-[#FF9F1C] whitespace-nowrap">
            <Save className="h-3.5 w-3.5 text-[#FF9F1C]" /> Save
          </button>
          <select
            aria-label="Load Structured Text sample program"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) loadSampleById(e.target.value);
              e.target.value = '';
            }}
            className="max-w-[140px] rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="" disabled>Load Example...</option>
            {ST_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button type="button" onClick={handleFormat} title="Format code" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#9BA1AE] hover:text-[#F4F7FB] whitespace-nowrap">
            <AlignLeft className="h-3.5 w-3.5" /> Format
          </button>
          <button type="button" onClick={handleValidate} title="Validate syntax" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#38BDF8] hover:border-[#38BDF8] whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5" /> Validate
          </button>
          {saveStatus && <span className="font-mono text-[11px] text-[#38BDF8] whitespace-nowrap">{saveStatus}</span>}
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRunToggle}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              runState === 'RUN'
                ? 'bg-red-500/20 text-red-300 border border-red-500/50 hover:bg-red-500/30'
                : 'bg-[#FF9F1C] text-[#07080A] hover:bg-[#FFB142]'
            }`}
          >
            {runState === 'RUN' ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {runState === 'RUN' ? 'Stop' : 'Run'}
          </button>
          <button
            type="button"
            onClick={runSingleScan}
            disabled={runState === 'RUN'}
            className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] disabled:opacity-40 whitespace-nowrap"
          >
            <StepForward className="h-3.5 w-3.5" /> Step
          </button>
          <button
            type="button"
            onClick={() => {
              resetSim();
              pushLog('info', 'Simulation reset.');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Sim
          </button>
          <button
            type="button"
            onClick={() => setCode(lastSavedOrSampleCode)}
            className="hidden 2xl:inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#9BA1AE] hover:text-[#F4F7FB] whitespace-nowrap"
          >
            Reset Code
          </button>
          <span
            className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold whitespace-nowrap ${
              runState === 'RUN'
                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                : runState === 'ERROR'
                  ? 'border-red-500/50 bg-red-500/15 text-red-300'
                  : 'border-[#22262F] bg-[#07080A] text-[#9BA1AE]'
            }`}
          >
            {runState} · #{memory.scanCount}
          </span>
          <Link
            to="/ide/ladder"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2 py-1.5 text-xs text-[#38BDF8] hover:border-[#38BDF8] whitespace-nowrap"
          >
            <Cpu className="h-3.5 w-3.5" /> LD IDE
          </Link>
          <button
            type="button"
            onClick={() => setFullScreen((f) => !f)}
            aria-label={fullScreen ? 'Exit full screen' : 'Enter full screen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262F] bg-[#07080A] text-[#9BA1AE] hover:text-[#F4F7FB] shrink-0"
          >
            {fullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* MAIN SPLIT WORKSPACE */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* EDITOR */}
        <section className="flex flex-col bg-[#07080A] lg:col-span-8 min-h-[380px] lg:min-h-0 lg:overflow-hidden">
          <div className="flex shrink-0 items-center justify-between border-b border-[#1B1F27] bg-[#0C0E12] px-4 py-1.5 font-mono text-[11px] text-[#9BA1AE]">
            <span>{programName}.st · IEC 61131-3 Structured Text</span>
            <span className={diagnostics.length > 0 ? 'text-red-400' : 'text-[#38BDF8]'}>
              {diagnostics.length === 0 ? '0 errors' : `${diagnostics.length} issue(s)`}
            </span>
          </div>
          <div className="flex-1 min-h-[340px] lg:min-h-0 overflow-hidden">
            <StCodeEditor value={code} onChange={setCode} diagnostics={diagnostics} />
          </div>
        </section>

        {/* RIGHT PANEL: PLANT, I/O & VARIABLE WATCH */}
        <aside className="border-t lg:border-t-0 lg:border-l border-[#22262F] bg-[#0C0E12] p-3 lg:col-span-4 lg:min-h-0 overflow-y-auto space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#FF9F1C]">
                Virtual Plant
              </span>
              <select
                aria-label="Select virtual plant device"
                value={plantScene}
                onChange={(e) => setPlantScene(e.target.value as PlantSceneId)}
                className="rounded-md border border-[#22262F] bg-[#07080A] px-2 py-0.5 font-mono text-[10px] text-[#F4F7FB] focus:outline-none"
              >
                {PLANT_SCENE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>
            <VirtualPlantViewer scene={plantScene} memory={memory} onToggleInput={toggleInput} compact />
          </div>

          {/* Digital Inputs */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#38BDF8]">
              Digital Inputs (%IX0.0–%IX0.7)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DIGITAL_INPUT_ADDRESSES.slice(0, 6).map((addr) => {
                const on = Boolean(memory.inputs[addr]);
                const lbl = inputLabels[addr] ?? `Input ${addr.slice(-1)}`;
                return (
                  <div key={addr} className="flex items-center justify-between gap-2 rounded-lg border border-[#22262F] bg-[#111318] px-2.5 py-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${on ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'}`} />
                      <span className="font-mono text-xs font-semibold text-[#F4F7FB]">{addr}</span>
                      <span className="truncate text-[11px] text-[#9BA1AE]">{lbl}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onPointerDown={() => setInputLevel(addr, true)}
                        onPointerUp={() => setInputLevel(addr, false)}
                        onPointerLeave={() => { if (on) setInputLevel(addr, false); }}
                        aria-label={`Momentary pulse ${addr}`}
                        className="rounded border border-[#22262F] bg-[#07080A] px-1.5 py-0.5 font-mono text-[9px] text-[#9BA1AE] hover:text-[#F4F7FB]"
                      >
                        PB
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleInput(addr)}
                        aria-label={`Toggle input ${addr} (${lbl})`}
                        aria-pressed={on}
                        className={`min-w-[42px] rounded px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                          on
                            ? 'bg-[#38BDF8] text-[#07080A]'
                            : 'border border-[#22262F] bg-[#07080A] text-[#9BA1AE] hover:text-[#F4F7FB]'
                        }`}
                      >
                        {on ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Analog Input IW0 */}
          <div className="rounded-xl border border-[#22262F] bg-[#111318] p-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <label htmlFor="iw0-slider" className="text-[#9BA1AE]">Analog %IW0 (0–1000)</label>
              <span className="font-bold text-[#38BDF8]">{memory.analogInputs['IW0'] ?? 0}</span>
            </div>
            <input
              id="iw0-slider"
              type="range"
              min={0}
              max={1000}
              step={10}
              value={memory.analogInputs['IW0'] ?? 0}
              onChange={(e) => setAnalogIw0(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#FF9F1C]"
            />
          </div>

          {/* Digital Outputs */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#FF9F1C]">
              Digital Outputs (%QX0.0–%QX0.5)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DIGITAL_OUTPUT_ADDRESSES.slice(0, 6).map((addr) => {
                const on = Boolean(memory.outputs[addr]);
                return (
                  <div
                    key={addr}
                    data-testid={`st-output-${addr}`}
                    data-state={on ? 'on' : 'off'}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                      on ? 'border-[#38BDF8] bg-[#38BDF8]/15' : 'border-[#22262F] bg-[#111318]'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${on ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'}`} />
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold text-[#F4F7FB]">{addr}</div>
                      <div className="truncate text-[9px] text-[#9BA1AE]">{outputLabels[addr] ?? (on ? 'ON' : 'OFF')}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Variable & Timer/Counter Watch */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9BA1AE]">
              Variable Watch
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              {Object.entries(memory.vars).length === 0 ? (
                <div className="text-[11px] text-[#7E8594]">Run or Step to inspect live VAR values.</div>
              ) : (
                Object.entries(memory.vars).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between rounded-md border border-[#22262F] bg-[#07080A] px-2.5 py-1">
                    <span className="text-[#CBD5E1]">{k}</span>
                    <span className={v === true ? 'text-[#38BDF8] font-semibold' : typeof v === 'number' ? 'text-[#FF9F1C]' : 'text-[#7E8594]'}>
                      {typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : Number.isInteger(v) ? v : v.toFixed(2)}
                    </span>
                  </div>
                ))
              )}
              {Object.entries(memory.timers).map(([name, t]) => (
                <div key={name} className="flex items-center justify-between rounded-md border border-[#22262F] bg-[#07080A] px-2.5 py-1">
                  <span className="text-[#38BDF8]">{name} ({t.type})</span>
                  <span className="text-[#F4F7FB]">{t.et}/{t.pt}ms · Q={t.q ? '1' : '0'}</span>
                </div>
              ))}
              {Object.entries(memory.counters).map(([name, c]) => (
                <div key={name} className="flex items-center justify-between rounded-md border border-[#22262F] bg-[#07080A] px-2.5 py-1">
                  <span className="text-[#FF9F1C]">{name} ({c.type})</span>
                  <span className="text-[#F4F7FB]">CV={c.cv}/{c.pv} · Q={c.q ? '1' : '0'}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM WORKBENCH PANEL */}
      <div className="h-44 border-t border-[#22262F] bg-[#111318] flex flex-col shrink-0">
        <div className="flex items-center justify-between gap-2 border-b border-[#22262F] bg-[#0C0E12] px-3">
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
            {[
              { id: 'console', label: 'Console', icon: Terminal },
              { id: 'problems', label: `Problems (${diagnostics.length})`, icon: AlertTriangle },
              { id: 'challenges', label: 'Challenges', icon: Trophy },
              { id: 'docs', label: 'ST Reference', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              const active = bottomTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setBottomTab(t.id as typeof bottomTab)}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
                    active
                      ? 'border-[#FF9F1C] text-[#FF9F1C]'
                      : 'border-transparent text-[#9BA1AE] hover:text-[#F4F7FB]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline font-mono text-[10px] text-[#7E8594]">
            Safe AST Interpreter · Virtual PLC Simulator
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 text-xs">
          {bottomTab === 'console' && (
            <div className="space-y-1 font-mono text-[11px]">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.level === 'error'
                      ? 'text-red-300'
                      : entry.level === 'success'
                        ? 'text-[#38BDF8]'
                        : entry.level === 'warning'
                          ? 'text-[#FF9F1C]'
                          : 'text-[#9BA1AE]'
                  }
                >
                  <span className="text-[#7E8594] mr-2">[{entry.timestamp}]</span>
                  {entry.message}
                </div>
              ))}
            </div>
          )}

          {bottomTab === 'problems' && (
            diagnostics.length === 0 ? (
              <div className="font-mono text-xs text-[#38BDF8]">No syntax or runtime problems detected.</div>
            ) : (
              <ul className="space-y-1.5 font-mono text-[11px]">
                {diagnostics.map((d, i) => (
                  <li key={i} className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-red-200">
                    <span className="font-bold text-red-400">Line {d.line}, Col {d.column}:</span> {d.message}
                  </li>
                ))}
              </ul>
            )
          )}

          {bottomTab === 'challenges' && (
            <div className="grid gap-3 md:grid-cols-12">
              <div className="md:col-span-4 space-y-1.5">
                {stChallenges.map((c) => {
                  const done = progress.completedChallengeIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActiveChallengeId(c.id);
                        setChallengeResult(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                        activeChallenge.id === c.id
                          ? 'border-[#FF9F1C] bg-[#07080A] text-[#F4F7FB]'
                          : 'border-[#22262F] bg-[#07080A]/50 text-[#9BA1AE]'
                      }`}
                    >
                      <span className="truncate font-medium">{c.title}</span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="md:col-span-8 rounded-xl border border-[#22262F] bg-[#07080A] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display font-bold text-[#F4F7FB]">{activeChallenge.title}</div>
                  <div className="flex items-center gap-2">
                    {activeChallenge.starterSt && (
                      <button
                        type="button"
                        onClick={() => {
                          setCode(activeChallenge.starterSt!);
                          setInputLabels(activeChallenge.inputLabels);
                          setOutputLabels(activeChallenge.outputLabels);
                          setPlantScene(activeChallenge.plantScene);
                          setProgramName(activeChallenge.title);
                        }}
                        className="rounded-lg border border-[#22262F] px-2.5 py-1 text-[11px] text-[#9BA1AE] hover:text-[#F4F7FB]"
                      >
                        Load Starter
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleVerifyChallenge}
                      className="rounded-lg bg-[#FF9F1C] px-3 py-1 text-[11px] font-semibold text-[#07080A] hover:bg-[#FFB142]"
                    >
                      Verify Challenge
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-[#CBD5E1]">{activeChallenge.objective}</p>
                <p className="mt-1 text-[11px] text-[#9BA1AE]">Hint: {activeChallenge.hint}</p>
                {challengeResult && (
                  <div className="mt-2.5 space-y-1 font-mono text-[10px]">
                    {challengeResult.stepResults.map((sr, i) => (
                      <div key={i} className={sr.passed ? 'text-[#38BDF8]' : 'text-red-300'}>
                        {sr.passed ? 'PASS' : 'FAIL'} — {sr.description} ({sr.detail})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {bottomTab === 'docs' && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ST_DOCS.map((doc) => (
                <div key={doc.code} className="rounded-lg border border-[#22262F] bg-[#07080A] p-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-[#FF9F1C]">{doc.code}</span>
                    <span className="text-[#38BDF8] truncate ml-2">{doc.symbol}</span>
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-[#9BA1AE]">{doc.summary}</p>
                  <code className="mt-1 block truncate text-[10px] text-[#F4F7FB]">{doc.example}</code>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* OPEN SAVED PROGRAM MODAL */}
      {openModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080A]/80 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Open saved Structured Text program"
          onClick={() => setOpenModal(false)}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#22262F] bg-[#111318] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F4F7FB]">Saved Structured Text Programs</h2>
              <button type="button" onClick={() => setOpenModal(false)} aria-label="Close modal" className="text-[#9BA1AE] hover:text-[#F4F7FB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {savedStPrograms.length === 0 ? (
                <p className="text-xs text-[#9BA1AE]">No saved Structured Text programs yet.</p>
              ) : (
                savedStPrograms.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCode(p.content);
                      setLastSavedOrSampleCode(p.content);
                      setProgramId(p.id);
                      setProgramName(p.name);
                      setPlantScene(p.plantScene);
                      setRunState('STOP');
                      resetSim();
                      setOpenModal(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[#22262F] bg-[#07080A] px-3.5 py-2.5 text-left hover:border-[#FF9F1C]"
                  >
                    <span className="text-sm font-medium text-[#F4F7FB]">{p.name}</span>
                    <span className="font-mono text-[10px] text-[#7E8594]">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
