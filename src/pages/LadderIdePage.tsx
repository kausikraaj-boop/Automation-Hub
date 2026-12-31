import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Code2,
  FolderOpen,
  GitBranch,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RotateCcw,
  Save,
  Square,
  StepForward,
  Terminal,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  createInitialMemory,
  DIGITAL_INPUT_ADDRESSES,
  DIGITAL_OUTPUT_ADDRESSES,
  executeLadderScan,
  MEMORY_BIT_ADDRESSES,
  validateLadderRungs,
} from '../plc/ladderEngine';
import {
  cloneRungs,
  LADDER_DOCS,
  LADDER_SAMPLES,
  PLC_CHALLENGES,
  verifyLadderChallenge,
  type ChallengeVerificationResult,
} from '../plc/samples';
import type {
  LadderElement,
  LadderInstructionType,
  LadderNode,
  LadderRung,
  PlcLogEntry,
  PlcMemory,
  PlcRunState,
} from '../plc/types';
import { useAuth } from '../context/AuthContext';
import type { PlantSceneId } from '../utils/api';
import { PLANT_SCENE_OPTIONS, VirtualPlantViewer } from '../components/VirtualPlantViewer';

const SCAN_INTERVAL_MS = 100;
const SCAN_DT_MS = 100;

interface LadderLocationState {
  sampleId?: string;
  savedProgramId?: string;
  customRungs?: LadderRung[];
  programName?: string;
  plantScene?: PlantSceneId;
  inputLabels?: Record<string, string>;
  outputLabels?: Record<string, string>;
}

const TOOLBOX_ITEMS: { type: LadderInstructionType | 'BRANCH'; label: string; symbol: string; group: string; tip: string }[] = [
  { type: 'NO', label: 'NO Contact', symbol: '—| |—', group: 'Contacts', tip: 'Passes power when bit = 1' },
  { type: 'NC', label: 'NC Contact', symbol: '—|/|—', group: 'Contacts', tip: 'Passes power when bit = 0' },
  { type: 'BRANCH', label: 'OR Branch', symbol: '├─┤', group: 'Contacts', tip: 'Add parallel OR branch' },
  { type: 'OUT', label: 'Output Coil', symbol: '—( )—', group: 'Coils', tip: 'Writes rung state to Q/M bit' },
  { type: 'SET', label: 'SET Coil', symbol: '—(S)—', group: 'Coils', tip: 'Latches Q/M bit ON' },
  { type: 'RST', label: 'RST Coil', symbol: '—(R)—', group: 'Coils', tip: 'Resets Q/M bit OFF' },
  { type: 'TON', label: 'TON Timer', symbol: '[TON]', group: 'Blocks', tip: 'On-delay timer (ms)' },
  { type: 'TOF', label: 'TOF Timer', symbol: '[TOF]', group: 'Blocks', tip: 'Off-delay timer (ms)' },
  { type: 'CTU', label: 'CTU Counter', symbol: '[CTU]', group: 'Blocks', tip: 'Count-up counter' },
  { type: 'CTD', label: 'CTD Counter', symbol: '[CTD]', group: 'Blocks', tip: 'Count-down counter' },
];

const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

function makeDefaultElement(type: LadderInstructionType): LadderElement {
  switch (type) {
    case 'NO':
      return { id: uid('el'), type, address: 'I0.0', label: 'Input' };
    case 'NC':
      return { id: uid('el'), type, address: 'I0.1', label: 'Stop' };
    case 'OUT':
      return { id: uid('out'), type, address: 'Q0.0', label: 'Output' };
    case 'SET':
      return { id: uid('out'), type, address: 'M0.0', label: 'Latch' };
    case 'RST':
      return { id: uid('out'), type, address: 'M0.0', label: 'Reset' };
    case 'TON':
      return { id: uid('tmr'), type, address: 'T0', label: 'Delay', presetMs: 2000 };
    case 'TOF':
      return { id: uid('tmr'), type, address: 'T1', label: 'OffDly', presetMs: 2000 };
    case 'CTU':
      return { id: uid('cnt'), type, address: 'C0', label: 'Count', presetValue: 5, resetAddress: 'I0.3' };
    case 'CTD':
      return { id: uid('cnt'), type, address: 'C1', label: 'Down', presetValue: 5, resetAddress: 'I0.3' };
  }
}

interface SelectedElementRef {
  rungId: string;
  elementId: string;
}

export const LadderIdePage: React.FC = () => {
  const location = useLocation();
  const navState = (location.state ?? {}) as LadderLocationState;
  const { savedPrograms, saveProgram, progress, markChallengeComplete, user } = useAuth();

  const defaultSample = LADDER_SAMPLES[1]; // Motor Latching Circuit by default
  const [programId, setProgramId] = useState<string | undefined>(undefined);
  const [programName, setProgramName] = useState<string>(defaultSample.name);
  const [plantScene, setPlantScene] = useState<PlantSceneId>(defaultSample.plantScene);
  const [inputLabels, setInputLabels] = useState<Record<string, string>>(defaultSample.inputLabels);
  const [outputLabels, setOutputLabels] = useState<Record<string, string>>(defaultSample.outputLabels);
  const [rungs, setRungs] = useState<LadderRung[]>(() => cloneRungs(defaultSample.rungs));
  const [selectedRungId, setSelectedRungId] = useState<string>(defaultSample.rungs[0].id);
  const [selectedBranchTarget, setSelectedBranchTarget] = useState<{ rungId: string; branchId: string; pathIdx: number } | null>(null);
  const [selectedEl, setSelectedEl] = useState<SelectedElementRef | null>(null);

  const [runState, setRunState] = useState<PlcRunState>('STOP');
  const [memory, setMemory] = useState<PlcMemory>(() => createInitialMemory());
  const [energizedElements, setEnergizedElements] = useState<Set<string>>(() => new Set());
  const [energizedPaths, setEnergizedPaths] = useState<Set<string>>(() => new Set());
  const [energizedRungs, setEnergizedRungs] = useState<Set<string>>(() => new Set());
  const [errors, setErrors] = useState<string[]>([]);
  const [logs, setLogs] = useState<PlcLogEntry[]>([
    {
      id: uid('log'),
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      message: 'Virtual PLC ready (Ladder Logic IDE). Click Run to start deterministic scan cycles.',
    },
  ]);

  const [bottomTab, setBottomTab] = useState<'console' | 'errors' | 'challenges' | 'docs'>('console');
  const [fullScreen, setFullScreen] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(PLC_CHALLENGES[0].id);
  const [challengeResult, setChallengeResult] = useState<ChallengeVerificationResult | null>(null);

  const rungsRef = useRef(rungs);
  rungsRef.current = rungs;
  const memoryRef = useRef(memory);
  memoryRef.current = memory;

  const pushLog = useCallback((level: PlcLogEntry['level'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-90),
      { id: uid('log'), timestamp: new Date().toLocaleTimeString(), level, message },
    ]);
  }, []);

  const loadSampleById = useCallback(
    (id: string) => {
      const sample = LADDER_SAMPLES.find((s) => s.id === id);
      if (!sample) return;
      const cloned = cloneRungs(sample.rungs);
      setRunState('STOP');
      setProgramId(undefined);
      setProgramName(sample.name);
      setPlantScene(sample.plantScene);
      setInputLabels(sample.inputLabels);
      setOutputLabels(sample.outputLabels);
      setRungs(cloned);
      setSelectedRungId(cloned[0]?.id ?? '');
      setSelectedEl(null);
      setSelectedBranchTarget(null);
      setMemory(createInitialMemory());
      setEnergizedElements(new Set());
      setEnergizedPaths(new Set());
      setEnergizedRungs(new Set());
      setErrors([]);
      pushLog('info', `Loaded sample "${sample.name}".`);
    },
    [pushLog],
  );

  // Hydrate from navigation state (from Projects, Modules, Playground Hub, Dashboard)
  useEffect(() => {
    if (navState.sampleId) {
      loadSampleById(navState.sampleId);
    } else if (navState.savedProgramId) {
      const found = savedPrograms.find((p) => p.id === navState.savedProgramId && p.language === 'ladder');
      if (found) {
        try {
          const parsed = JSON.parse(found.content) as LadderRung[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setRunState('STOP');
            setProgramId(found.id);
            setProgramName(found.name);
            setPlantScene(found.plantScene);
            setRungs(parsed);
            setSelectedRungId(parsed[0].id);
            setMemory(createInitialMemory());
            pushLog('info', `Opened saved program "${found.name}".`);
          }
        } catch {
          pushLog('error', `Could not parse saved program "${found.name}".`);
        }
      }
    } else if (navState.customRungs && navState.customRungs.length > 0) {
      const cloned = cloneRungs(navState.customRungs);
      setRunState('STOP');
      setProgramId(undefined);
      setProgramName(navState.programName ?? 'Project Program');
      setPlantScene(navState.plantScene ?? 'motor');
      if (navState.inputLabels) setInputLabels(navState.inputLabels);
      if (navState.outputLabels) setOutputLabels(navState.outputLabels);
      setRungs(cloned);
      setSelectedRungId(cloned[0].id);
      setMemory(createInitialMemory());
      pushLog('info', `Loaded project "${navState.programName ?? 'Project Program'}" into Ladder IDE.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // Execute one deterministic scan
  const runSingleScan = useCallback(() => {
    const res = executeLadderScan(rungsRef.current, memoryRef.current, SCAN_DT_MS);
    memoryRef.current = res.memory;
    setMemory(res.memory);
    setEnergizedElements(res.energizedElements);
    setEnergizedPaths(res.energizedPaths);
    setEnergizedRungs(res.energizedRungs);
    setErrors(res.errors);
    if (res.errors.length > 0) {
      setRunState('ERROR');
      setBottomTab('errors');
      pushLog('error', res.errors[0]);
    }
  }, [pushLog]);

  useEffect(() => {
    if (runState !== 'RUN') return;
    runSingleScan();
    const timer = window.setInterval(runSingleScan, SCAN_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [runState, runSingleScan]);

  const handleRunToggle = () => {
    if (runState === 'RUN') {
      setRunState('STOP');
      setEnergizedElements(new Set());
      setEnergizedPaths(new Set());
      setEnergizedRungs(new Set());
      pushLog('info', 'PLC stopped.');
      return;
    }
    const validation = validateLadderRungs(rungs);
    setErrors(validation);
    if (validation.length > 0) {
      setRunState('ERROR');
      setBottomTab('errors');
      pushLog('error', `Validation failed: ${validation[0]}`);
      return;
    }
    setRunState('RUN');
    pushLog('success', 'PLC switched to RUN mode.');
  };

  const handleResetSim = () => {
    const fresh = createInitialMemory();
    memoryRef.current = fresh;
    setMemory(fresh);
    setEnergizedElements(new Set());
    setEnergizedPaths(new Set());
    setEnergizedRungs(new Set());
    pushLog('info', 'Simulation memory, timers, counters, and I/O reset.');
  };

  const handleNewProgram = () => {
    const freshRung: LadderRung = {
      id: uid('r'),
      comment: 'New rung — click instructions on the left to build logic',
      nodes: [{ kind: 'element', element: { id: uid('e'), type: 'NO', address: 'I0.0', label: 'Start' } }],
      outputs: [{ id: uid('o'), type: 'OUT', address: 'Q0.0', label: 'Output' }],
    };
    setRunState('STOP');
    setProgramId(undefined);
    setProgramName('Untitled Ladder');
    setRungs([freshRung]);
    setSelectedRungId(freshRung.id);
    setSelectedEl(null);
    setSelectedBranchTarget(null);
    handleResetSim();
  };

  const handleSave = async () => {
    try {
      const saved = await saveProgram({
        id: programId,
        name: programName.trim() || 'Untitled Ladder',
        language: 'ladder',
        description: `${rungs.length} rung(s) Ladder Logic program`,
        plantScene,
        content: JSON.stringify(rungs),
      });
      setProgramId(saved.id);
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

  const insertInstruction = (itemType: LadderInstructionType | 'BRANCH', targetRungId?: string) => {
    const rId = targetRungId || selectedRungId || rungs[0]?.id;
    if (!rId) return;

    setRungs((prev) =>
      prev.map((rung) => {
        if (rung.id !== rId) return rung;
        if (itemType === 'OUT' || itemType === 'SET' || itemType === 'RST') {
          const el = makeDefaultElement(itemType);
          setSelectedEl({ rungId: rId, elementId: el.id });
          return { ...rung, outputs: [...rung.outputs, el] };
        }
        if (itemType === 'BRANCH') {
          const br: LadderNode = {
            kind: 'branch',
            id: uid('br'),
            paths: [
              [makeDefaultElement('NO')],
              [{ id: uid('el'), type: 'NO', address: 'Q0.0', label: 'Seal-In' }],
            ],
          };
          return { ...rung, nodes: [...rung.nodes, br] };
        }
        const el = makeDefaultElement(itemType);
        setSelectedEl({ rungId: rId, elementId: el.id });
        if (selectedBranchTarget && selectedBranchTarget.rungId === rId) {
          return {
            ...rung,
            nodes: rung.nodes.map((node) => {
              if (node.kind === 'branch' && node.id === selectedBranchTarget.branchId) {
                return {
                  ...node,
                  paths: node.paths.map((p, idx) =>
                    idx === selectedBranchTarget.pathIdx ? [...p, el] : p,
                  ),
                };
              }
              return node;
            }),
          };
        }
        return { ...rung, nodes: [...rung.nodes, { kind: 'element', element: el }] };
      }),
    );
  };

  const addRung = () => {
    const nr: LadderRung = {
      id: uid('r'),
      comment: `Rung ${rungs.length + 1}`,
      nodes: [],
      outputs: [{ id: uid('o'), type: 'OUT', address: 'Q0.0', label: 'Coil' }],
    };
    setRungs((prev) => [...prev, nr]);
    setSelectedRungId(nr.id);
    setSelectedBranchTarget(null);
  };

  const deleteRung = (rId: string) => {
    setRungs((prev) => {
      const next = prev.filter((r) => r.id !== rId);
      if (selectedRungId === rId) setSelectedRungId(next[0]?.id ?? '');
      return next;
    });
    if (selectedEl?.rungId === rId) setSelectedEl(null);
  };

  const addBranchPath = (rungId: string, branchId: string) => {
    setRungs((prev) =>
      prev.map((r) =>
        r.id !== rungId
          ? r
          : {
              ...r,
              nodes: r.nodes.map((n) =>
                n.kind === 'branch' && n.id === branchId
                  ? { ...n, paths: [...n.paths, [makeDefaultElement('NO')]] }
                  : n,
              ),
            },
      ),
    );
  };

  const updateSelectedElement = (patch: Partial<LadderElement>) => {
    if (!selectedEl) return;
    setRungs((prev) =>
      prev.map((r) => {
        if (r.id !== selectedEl.rungId) return r;
        const patchEl = (el: LadderElement) => (el.id === selectedEl.elementId ? { ...el, ...patch } : el);
        return {
          ...r,
          nodes: r.nodes.map((n) =>
            n.kind === 'element'
              ? { ...n, element: patchEl(n.element) }
              : { ...n, paths: n.paths.map((p) => p.map(patchEl)) },
          ),
          outputs: r.outputs.map(patchEl),
        };
      }),
    );
  };

  const deleteSelectedElement = () => {
    if (!selectedEl) return;
    setRungs((prev) =>
      prev.map((r) => {
        if (r.id !== selectedEl.rungId) return r;
        const nextNodes: LadderNode[] = [];
        for (const n of r.nodes) {
          if (n.kind === 'element') {
            if (n.element.id !== selectedEl.elementId) nextNodes.push(n);
          } else {
            const nextPaths = n.paths
              .map((p) => p.filter((el) => el.id !== selectedEl.elementId))
              .filter((p) => p.length > 0);
            if (nextPaths.length === 1) {
              for (const el of nextPaths[0]) nextNodes.push({ kind: 'element', element: el });
            } else if (nextPaths.length > 1) {
              nextNodes.push({ ...n, paths: nextPaths });
            }
          }
        }
        return {
          ...r,
          nodes: nextNodes,
          outputs: r.outputs.filter((o) => o.id !== selectedEl.elementId),
        };
      }),
    );
    setSelectedEl(null);
  };

  const inspectedElement = useMemo<LadderElement | null>(() => {
    if (!selectedEl) return null;
    const rung = rungs.find((r) => r.id === selectedEl.rungId);
    if (!rung) return null;
    for (const o of rung.outputs) if (o.id === selectedEl.elementId) return o;
    for (const n of rung.nodes) {
      if (n.kind === 'element' && n.element.id === selectedEl.elementId) return n.element;
      if (n.kind === 'branch') {
        for (const p of n.paths) for (const el of p) if (el.id === selectedEl.elementId) return el;
      }
    }
    return null;
  }, [rungs, selectedEl]);

  const ladderChallenges = useMemo(() => PLC_CHALLENGES.filter((c) => c.language === 'ladder'), []);
  const activeChallenge = ladderChallenges.find((c) => c.id === activeChallengeId) ?? ladderChallenges[0];
  const savedLadderPrograms = useMemo(() => savedPrograms.filter((p) => p.language === 'ladder'), [savedPrograms]);

  const handleVerifyChallenge = async () => {
    const res = verifyLadderChallenge(activeChallenge, rungs);
    setChallengeResult(res);
    if (res.passed) {
      await markChallengeComplete(activeChallenge.id);
      pushLog('success', `Challenge passed: "${activeChallenge.title}"!`);
    } else {
      pushLog('warning', `Challenge "${activeChallenge.title}" has failing checks.`);
    }
  };

  const renderElementChip = (rungId: string, el: LadderElement) => {
    const hot = energizedElements.has(el.id);
    const isSel = selectedEl?.elementId === el.id;
    const timerState = (el.type === 'TON' || el.type === 'TOF') ? memory.timers[el.address.toUpperCase()] : undefined;
    const counterState = (el.type === 'CTU' || el.type === 'CTD') ? memory.counters[el.address.toUpperCase()] : undefined;

    const glyph =
      el.type === 'NO'
        ? '|  |'
        : el.type === 'NC'
          ? '| / |'
          : el.type === 'OUT'
            ? '(  )'
            : el.type === 'SET'
              ? '( S )'
              : el.type === 'RST'
                ? '( R )'
                : el.type;

    const isBlock = el.type === 'TON' || el.type === 'TOF' || el.type === 'CTU' || el.type === 'CTD';

    return (
      <button
        key={el.id}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setSelectedRungId(rungId);
          setSelectedEl({ rungId, elementId: el.id });
        }}
        className={`group relative flex flex-col items-center rounded-lg border px-3 py-1.5 font-mono transition shrink-0 ${
          isSel
            ? 'border-[#FF9F1C] bg-[#FF9F1C]/15 ring-1 ring-[#FF9F1C]/60'
            : hot
              ? 'border-[#38BDF8] bg-[#38BDF8]/15'
              : 'border-[#22262F] bg-[#07080A] hover:border-[#38BDF8]/60'
        }`}
      >
        <span className={`text-[10px] font-semibold ${hot ? 'text-[#38BDF8]' : 'text-[#F4F7FB]'}`}>
          {el.address}
        </span>
        <span
          className={`my-0.5 text-sm font-bold tracking-tight ${
            hot ? 'text-[#38BDF8]' : el.type === 'OUT' || el.type === 'SET' || el.type === 'RST' ? 'text-[#FF9F1C]' : 'text-[#CBD5E1]'
          }`}
        >
          {glyph}
        </span>
        <span className="max-w-[82px] truncate text-[9px] text-[#9BA1AE]">
          {isBlock && timerState
            ? `${timerState.et}/${timerState.pt}ms`
            : isBlock && counterState
              ? `${counterState.cv}/${counterState.pv}`
              : el.type === 'TON' || el.type === 'TOF'
                ? `${el.presetMs ?? 2000}ms`
                : el.type === 'CTU' || el.type === 'CTD'
                  ? `PV:${el.presetValue ?? 5}`
                  : el.label || el.type}
        </span>
      </button>
    );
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
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#22262F] bg-[#111318] px-3 py-2 sm:px-4">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#38BDF8] whitespace-nowrap">
            LD IDE
          </span>
          <input
            type="text"
            value={programName}
            onChange={(e) => setProgramName(e.target.value)}
            aria-label="Program name"
            className="w-44 sm:w-56 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs font-semibold text-[#F4F7FB] focus:border-[#FF9F1C] focus:outline-none"
          />
          <button type="button" onClick={handleNewProgram} title="New program" className="rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap">
            New
          </button>
          <button type="button" onClick={() => setOpenModal(true)} title="Open saved program" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap">
            <FolderOpen className="h-3.5 w-3.5" /> Open
          </button>
          <button type="button" onClick={handleSave} title="Save program" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] hover:border-[#FF9F1C] whitespace-nowrap">
            <Save className="h-3.5 w-3.5 text-[#FF9F1C]" /> Save
          </button>
          <select
            aria-label="Load Ladder sample program"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) loadSampleById(e.target.value);
              e.target.value = '';
            }}
            className="rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="" disabled>Load Example...</option>
            {LADDER_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          {saveStatus && <span className="font-mono text-[11px] text-[#38BDF8]">{saveStatus}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunToggle}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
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
            title="Execute one PLC scan cycle"
            className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] disabled:opacity-40 whitespace-nowrap"
          >
            <StepForward className="h-3.5 w-3.5" /> Step
          </button>
          <button
            type="button"
            onClick={handleResetSim}
            title="Reset simulation I/O and timers"
            className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#F4F7FB] hover:border-[#38BDF8] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Sim
          </button>
          <span
            className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold ${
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
            to="/ide/st"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#FF9F1C] hover:border-[#FF9F1C] whitespace-nowrap"
          >
            <Code2 className="h-3.5 w-3.5" /> ST IDE
          </Link>
          <button
            type="button"
            onClick={() => setFullScreen((f) => !f)}
            aria-label={fullScreen ? 'Exit full screen' : 'Enter full screen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#22262F] bg-[#07080A] text-[#9BA1AE] hover:text-[#F4F7FB]"
          >
            {fullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT PANEL: TOOLBOX & INSPECTOR */}
        <aside className="border-b lg:border-b-0 lg:border-r border-[#22262F] bg-[#0C0E12] p-3 lg:col-span-2 lg:min-h-0 overflow-y-auto">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9BA1AE]">
            Instructions
          </div>
          <p className="mt-1 text-[11px] text-[#7E8594]">Click or drag onto a rung</p>
          <div className="mt-2.5 grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {TOOLBOX_ITEMS.map((item) => (
              <button
                key={item.type}
                type="button"
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', item.type)}
                onClick={() => insertInstruction(item.type)}
                title={item.tip}
                className="flex items-center justify-between rounded-lg border border-[#22262F] bg-[#111318] px-2.5 py-2 text-left transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
              >
                <span className="text-xs font-medium text-[#F4F7FB] truncate">{item.label}</span>
                <span className="ml-1 font-mono text-[10px] text-[#FF9F1C] shrink-0">{item.symbol}</span>
              </button>
            ))}
          </div>

          {/* Element Properties Inspector */}
          {inspectedElement && (
            <div className="mt-5 rounded-xl border border-[#FF9F1C]/40 bg-[#111318] p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF9F1C]">
                  Edit {inspectedElement.type}
                </span>
                <button
                  type="button"
                  onClick={deleteSelectedElement}
                  aria-label="Delete selected instruction"
                  className="rounded p-1 text-[#9BA1AE] hover:bg-[#07080A] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2.5 space-y-2.5">
                <div>
                  <label htmlFor="el-addr" className="block font-mono text-[10px] text-[#9BA1AE]">Address / Name</label>
                  <input
                    id="el-addr"
                    type="text"
                    value={inspectedElement.address}
                    onChange={(e) => updateSelectedElement({ address: e.target.value.toUpperCase() })}
                    list="plc-bit-list"
                    className="mt-1 w-full rounded-md border border-[#22262F] bg-[#07080A] px-2 py-1 font-mono text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
                  />
                  <datalist id="plc-bit-list">
                    {[...DIGITAL_INPUT_ADDRESSES, ...DIGITAL_OUTPUT_ADDRESSES, ...MEMORY_BIT_ADDRESSES, 'T0.Q', 'T1.Q', 'C0.Q'].map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="el-label" className="block font-mono text-[10px] text-[#9BA1AE]">Tag Label</label>
                  <input
                    id="el-label"
                    type="text"
                    value={inspectedElement.label ?? ''}
                    onChange={(e) => updateSelectedElement({ label: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#22262F] bg-[#07080A] px-2 py-1 text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>
                {(inspectedElement.type === 'TON' || inspectedElement.type === 'TOF') && (
                  <div>
                    <label htmlFor="el-pt" className="block font-mono text-[10px] text-[#9BA1AE]">Preset (ms)</label>
                    <input
                      id="el-pt"
                      type="number"
                      min={0}
                      step={100}
                      value={inspectedElement.presetMs ?? 2000}
                      onChange={(e) => updateSelectedElement({ presetMs: Math.max(0, Number(e.target.value) || 0) })}
                      className="mt-1 w-full rounded-md border border-[#22262F] bg-[#07080A] px-2 py-1 font-mono text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                )}
                {(inspectedElement.type === 'CTU' || inspectedElement.type === 'CTD') && (
                  <>
                    <div>
                      <label htmlFor="el-pv" className="block font-mono text-[10px] text-[#9BA1AE]">Preset (PV)</label>
                      <input
                        id="el-pv"
                        type="number"
                        min={0}
                        value={inspectedElement.presetValue ?? 5}
                        onChange={(e) => updateSelectedElement({ presetValue: Math.max(0, Number(e.target.value) || 0) })}
                        className="mt-1 w-full rounded-md border border-[#22262F] bg-[#07080A] px-2 py-1 font-mono text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="el-rst" className="block font-mono text-[10px] text-[#9BA1AE]">Reset / Load Bit</label>
                      <input
                        id="el-rst"
                        type="text"
                        value={inspectedElement.resetAddress ?? ''}
                        onChange={(e) => updateSelectedElement({ resetAddress: e.target.value.toUpperCase() })}
                        placeholder="e.g. I0.3"
                        className="mt-1 w-full rounded-md border border-[#22262F] bg-[#07080A] px-2 py-1 font-mono text-xs text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* CENTER PANEL: LADDER DIAGRAM CANVAS */}
        <section
          className="bg-[#07080A] bg-engineering-grid-dense p-4 lg:col-span-7 overflow-auto min-h-[380px] lg:min-h-0"
          aria-label="Ladder diagram canvas"
        >
          <div className="space-y-4 min-w-[540px]">
            {rungs.map((rung, idx) => {
              const isSelected = selectedRungId === rung.id;
              return (
                <div
                  key={rung.id}
                  onClick={() => {
                    setSelectedRungId(rung.id);
                    setSelectedBranchTarget(null);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const kind = e.dataTransfer.getData('text/plain') as LadderInstructionType | 'BRANCH';
                    if (kind) insertInstruction(kind, rung.id);
                  }}
                  className={`rounded-xl border transition ${
                    isSelected
                      ? 'border-[#38BDF8]/70 bg-[#0C0E12]/90'
                      : 'border-[#22262F] bg-[#0C0E12]/60 hover:border-[#323846]'
                  }`}
                >
                  {/* Rung header */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#1B1F27] px-3 py-1.5">
                    <div className="flex flex-1 items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-[#FF9F1C]">
                        R{String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={rung.comment}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setRungs((prev) =>
                            prev.map((r) => (r.id === rung.id ? { ...r, comment: e.target.value } : r)),
                          )
                        }
                        aria-label={`Rung ${idx + 1} comment`}
                        className="w-full bg-transparent text-xs text-[#9BA1AE] focus:text-[#F4F7FB] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          insertInstruction('BRANCH', rung.id);
                        }}
                        title="Add parallel OR branch"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-[#9BA1AE] hover:bg-[#111318] hover:text-[#38BDF8]"
                      >
                        <GitBranch className="h-3 w-3" /> Branch
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRung(rung.id);
                        }}
                        aria-label={`Delete rung ${idx + 1}`}
                        className="rounded-md p-1 text-[#7E8594] hover:bg-[#111318] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Power rails & elements */}
                  <div className="flex items-center gap-0 overflow-x-auto px-2 py-4">
                    {/* Left hot rail */}
                    <div
                      className={`h-20 w-1.5 shrink-0 rounded-full ${
                        runState === 'RUN' ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'
                      }`}
                    />
                    <div className={`h-0.5 w-5 shrink-0 ${runState === 'RUN' ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'}`} />

                    {/* Nodes */}
                    <div className="flex items-center gap-0">
                      {rung.nodes.length === 0 ? (
                        <span className="px-3 font-mono text-[11px] text-[#7E8594]">
                          Always TRUE (click instruction to add)
                        </span>
                      ) : (
                        rung.nodes.map((node) => {
                          if (node.kind === 'element') {
                            return (
                              <React.Fragment key={node.element.id}>
                                {renderElementChip(rung.id, node.element)}
                                <div
                                  className={`h-0.5 w-5 shrink-0 ${
                                    energizedElements.has(node.element.id) ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'
                                  }`}
                                />
                              </React.Fragment>
                            );
                          }
                          const branchHot = node.paths.some((_, pIdx) => energizedPaths.has(`${node.id}:${pIdx}`));
                          return (
                            <React.Fragment key={node.id}>
                              <div className={`flex flex-col gap-2 rounded-lg border-x-2 bg-[#07080A]/50 px-2.5 py-2 ${branchHot ? 'border-[#38BDF8]' : 'border-[#38BDF8]/40'}`}>
                                {node.paths.map((path, pIdx) => {
                                  const pathHot = energizedPaths.has(`${node.id}:${pIdx}`);
                                  const isPathTarget =
                                    selectedBranchTarget?.branchId === node.id &&
                                    selectedBranchTarget.pathIdx === pIdx;
                                  return (
                                    <div
                                      key={pIdx}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedRungId(rung.id);
                                        setSelectedBranchTarget({ rungId: rung.id, branchId: node.id, pathIdx: pIdx });
                                      }}
                                      className={`flex items-center gap-0 rounded-md px-1 py-0.5 ${
                                        isPathTarget ? 'ring-1 ring-[#38BDF8]/60 bg-[#38BDF8]/5' : ''
                                      }`}
                                    >
                                      <div className={`h-0.5 w-2.5 ${pathHot ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'}`} />
                                      {path.map((el) => (
                                        <React.Fragment key={el.id}>
                                          {renderElementChip(rung.id, el)}
                                          <div
                                            className={`h-0.5 w-2.5 ${
                                              energizedElements.has(el.id) ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'
                                            }`}
                                          />
                                        </React.Fragment>
                                      ))}
                                    </div>
                                  );
                                })}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addBranchPath(rung.id, node.id);
                                  }}
                                  className="self-start font-mono text-[9px] text-[#9BA1AE] hover:text-[#38BDF8]"
                                >
                                  + Add OR path
                                </button>
                              </div>
                              <div className={`h-0.5 w-5 shrink-0 ${branchHot ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'}`} />
                            </React.Fragment>
                          );
                        })
                      )}
                    </div>

                    {/* Connecting flexible bus wire */}
                    <div
                      className={`h-0.5 min-w-[24px] flex-1 ${
                        energizedRungs.has(rung.id) ? 'bg-[#38BDF8]' : 'bg-[#2A2F3A]'
                      }`}
                    />

                    {/* Outputs column (supports multiple coils in parallel) */}
                    <div className="flex flex-col gap-1.5">
                      {rung.outputs.map((out) => renderElementChip(rung.id, out))}
                    </div>

                    <div className="h-0.5 w-5 shrink-0 bg-[#2A2F3A]" />
                    {/* Right neutral rail */}
                    <div className="h-20 w-1.5 shrink-0 rounded-full bg-[#475569]" />
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={addRung}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#22262F] bg-[#0C0E12]/60 px-4 py-2.5 text-xs font-semibold text-[#9BA1AE] transition hover:border-[#FF9F1C] hover:text-[#FF9F1C]"
            >
              <Plus className="h-4 w-4" /> Add New Rung
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: I/O SWITCHES, WATCH TABLE & VIRTUAL PLANT */}
        <aside className="border-t lg:border-t-0 lg:border-l border-[#22262F] bg-[#0C0E12] p-3 lg:col-span-3 lg:min-h-0 overflow-y-auto space-y-4">
          {/* Virtual Plant Viewer */}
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
              Digital Inputs (I0.0–I0.7)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DIGITAL_INPUT_ADDRESSES.map((addr) => {
                const on = Boolean(memory.inputs[addr]);
                const lbl = inputLabels[addr] ?? `Input ${addr.slice(-1)}`;
                return (
                  <div
                    key={addr}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#22262F] bg-[#111318] px-2.5 py-1.5"
                  >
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
                        title="Hold to pulse"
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

          {/* Digital Outputs */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#FF9F1C]">
              Digital Outputs (Q0.0–Q0.7)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DIGITAL_OUTPUT_ADDRESSES.slice(0, 6).map((addr) => {
                const on = Boolean(memory.outputs[addr]);
                return (
                  <div
                    key={addr}
                    data-testid={`output-${addr}`}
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

          {/* Timers & Counters Watch */}
          {(Object.keys(memory.timers).length > 0 || Object.keys(memory.counters).length > 0) && (
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9BA1AE]">
                Timers &amp; Counters
              </div>
              <div className="space-y-1 font-mono text-[11px]">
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
          )}
        </aside>
      </div>

      {/* BOTTOM WORKBENCH PANEL */}
      <div className="h-44 border-t border-[#22262F] bg-[#111318] flex flex-col shrink-0">
        <div className="flex items-center justify-between gap-2 border-b border-[#22262F] bg-[#0C0E12] px-3">
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
            {[
              { id: 'console', label: 'Console', icon: Terminal },
              { id: 'errors', label: `Errors (${errors.length})`, icon: AlertTriangle },
              { id: 'challenges', label: 'Challenges', icon: Trophy },
              { id: 'docs', label: 'Docs', icon: BookOpen },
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
            Virtual PLC Simulator · Not physical hardware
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

          {bottomTab === 'errors' && (
            errors.length === 0 ? (
              <div className="text-[#38BDF8] font-mono text-xs">No validation or runtime errors.</div>
            ) : (
              <ul className="space-y-1.5 text-red-300 font-mono text-[11px]">
                {errors.map((e, i) => (
                  <li key={i} className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5">
                    {e}
                  </li>
                ))}
              </ul>
            )
          )}

          {bottomTab === 'challenges' && (
            <div className="grid gap-3 md:grid-cols-12">
              <div className="md:col-span-4 space-y-1.5">
                {ladderChallenges.map((c) => {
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
                    {activeChallenge.starterLadder && (
                      <button
                        type="button"
                        onClick={() => {
                          setRungs(cloneRungs(activeChallenge.starterLadder!));
                          setInputLabels(activeChallenge.inputLabels);
                          setOutputLabels(activeChallenge.outputLabels);
                          setPlantScene(activeChallenge.plantScene);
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
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {LADDER_DOCS.map((doc) => (
                <div key={doc.code} className="rounded-lg border border-[#22262F] bg-[#07080A] p-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-[#FF9F1C]">{doc.code}</span>
                    <span className="text-[#38BDF8]">{doc.symbol}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#F4F7FB]">{doc.name}</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[#9BA1AE]">{doc.summary}</p>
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
          aria-label="Open saved Ladder program"
          onClick={() => setOpenModal(false)}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#22262F] bg-[#111318] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F4F7FB]">Saved Ladder Programs</h2>
              <button type="button" onClick={() => setOpenModal(false)} aria-label="Close modal" className="text-[#9BA1AE] hover:text-[#F4F7FB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {savedLadderPrograms.length === 0 ? (
                <p className="text-xs text-[#9BA1AE]">No saved Ladder programs yet.</p>
              ) : (
                savedLadderPrograms.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(p.content) as LadderRung[];
                        setRungs(parsed);
                        setProgramId(p.id);
                        setProgramName(p.name);
                        setPlantScene(p.plantScene);
                        setSelectedRungId(parsed[0]?.id ?? '');
                        setRunState('STOP');
                        handleResetSim();
                        setOpenModal(false);
                      } catch {
                        pushLog('error', `Failed to open "${p.name}".`);
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[#22262F] bg-[#07080A] px-3.5 py-2.5 text-left hover:border-[#38BDF8]"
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
