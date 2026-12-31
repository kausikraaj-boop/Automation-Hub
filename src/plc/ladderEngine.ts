import type {
  CounterState,
  LadderElement,
  LadderEvalResult,
  LadderRung,
  PlcMemory,
  TimerState,
} from './types';

export const DIGITAL_INPUT_ADDRESSES = ['I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7'] as const;
export const DIGITAL_OUTPUT_ADDRESSES = ['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7'] as const;
export const MEMORY_BIT_ADDRESSES = ['M0.0', 'M0.1', 'M0.2', 'M0.3', 'M0.4', 'M0.5', 'M0.6', 'M0.7'] as const;
export const ANALOG_INPUT_ADDRESSES = ['IW0', 'IW1'] as const;

export function createInitialMemory(): PlcMemory {
  const inputs: Record<string, boolean> = {};
  const outputs: Record<string, boolean> = {};
  const memory: Record<string, boolean> = {};
  for (const a of DIGITAL_INPUT_ADDRESSES) inputs[a] = false;
  for (const a of DIGITAL_OUTPUT_ADDRESSES) outputs[a] = false;
  for (const a of MEMORY_BIT_ADDRESSES) memory[a] = false;

  return {
    inputs,
    outputs,
    memory,
    analogInputs: { IW0: 0, IW1: 0 },
    analogOutputs: { QW0: 0, QW1: 0 },
    timers: {},
    counters: {},
    vars: {},
    scanCount: 0,
    elapsedMs: 0,
    lastScanDurationMs: 0,
  };
}

export function cloneMemory(mem: PlcMemory): PlcMemory {
  const timers: Record<string, TimerState> = {};
  for (const [k, v] of Object.entries(mem.timers)) timers[k] = { ...v };
  const counters: Record<string, CounterState> = {};
  for (const [k, v] of Object.entries(mem.counters)) counters[k] = { ...v };
  return {
    inputs: { ...mem.inputs },
    outputs: { ...mem.outputs },
    memory: { ...mem.memory },
    analogInputs: { ...mem.analogInputs },
    analogOutputs: { ...mem.analogOutputs },
    timers,
    counters,
    vars: { ...mem.vars },
    scanCount: mem.scanCount,
    elapsedMs: mem.elapsedMs,
    lastScanDurationMs: mem.lastScanDurationMs,
  };
}

export function normalizeAddress(raw: string): string {
  const trimmed = raw.trim().toUpperCase();
  // Support IEC 61131-3 %IX0.0, %QX0.0, %MX0.0, %IW0, %QW0
  if (trimmed.startsWith('%IX')) return `I${trimmed.slice(3)}`;
  if (trimmed.startsWith('%QX')) return `Q${trimmed.slice(3)}`;
  if (trimmed.startsWith('%MX')) return `M${trimmed.slice(3)}`;
  if (trimmed.startsWith('%IW')) return `IW${trimmed.slice(3)}`;
  if (trimmed.startsWith('%QW')) return `QW${trimmed.slice(3)}`;
  return trimmed;
}

export function readBit(mem: PlcMemory, rawAddress: string): boolean {
  const addr = normalizeAddress(rawAddress);
  if (addr in mem.inputs) return Boolean(mem.inputs[addr]);
  if (addr in mem.outputs) return Boolean(mem.outputs[addr]);
  if (addr in mem.memory) return Boolean(mem.memory[addr]);
  if (addr.endsWith('.Q')) {
    const base = addr.slice(0, -2);
    if (base in mem.timers) return Boolean(mem.timers[base].q);
    if (base in mem.counters) return Boolean(mem.counters[base].q);
  }
  if (addr.endsWith('.DN')) {
    const base = addr.slice(0, -3);
    if (base in mem.timers) return Boolean(mem.timers[base].q);
    if (base in mem.counters) return Boolean(mem.counters[base].q);
  }
  if (addr in mem.timers) return Boolean(mem.timers[addr].q);
  if (addr in mem.counters) return Boolean(mem.counters[addr].q);
  return false;
}

export function writeBit(mem: PlcMemory, rawAddress: string, value: boolean): boolean {
  const addr = normalizeAddress(rawAddress);
  if (addr.startsWith('Q')) {
    mem.outputs[addr] = value;
    return true;
  }
  if (addr.startsWith('M')) {
    mem.memory[addr] = value;
    return true;
  }
  return false;
}

export function stepTimer(
  mem: PlcMemory,
  id: string,
  type: 'TON' | 'TOF' | 'TP',
  input: boolean,
  ptMs: number,
  dtMs: number,
): TimerState {
  const key = id.trim().toUpperCase();
  const safePt = Math.max(0, Math.round(Number.isFinite(ptMs) ? ptMs : 1000));
  const safeDt = Math.max(0, Number.isFinite(dtMs) ? dtMs : 50);
  const existing = mem.timers[key] ?? {
    type,
    in: false,
    prevIn: false,
    q: false,
    et: 0,
    pt: safePt,
    running: false,
  };

  existing.type = type;
  existing.pt = safePt;
  const rising = input && !existing.prevIn;
  const falling = !input && existing.prevIn;

  if (type === 'TON') {
    if (input) {
      if (!existing.q) {
        existing.et = Math.min(safePt, existing.et + safeDt);
        existing.running = existing.et < safePt;
        if (existing.et >= safePt) {
          existing.q = true;
          existing.running = false;
        }
      } else {
        existing.et = safePt;
        existing.running = false;
      }
    } else {
      existing.et = 0;
      existing.q = false;
      existing.running = false;
    }
  } else if (type === 'TOF') {
    if (input) {
      existing.q = true;
      existing.et = 0;
      existing.running = false;
    } else if (falling || existing.running) {
      existing.et = Math.min(safePt, existing.et + safeDt);
      if (existing.et >= safePt) {
        existing.q = false;
        existing.running = false;
      } else {
        existing.q = true;
        existing.running = true;
      }
    } else {
      existing.q = false;
      existing.running = false;
    }
  } else {
    // TP (pulse)
    if (rising && !existing.running) {
      existing.running = true;
      existing.et = 0;
      existing.q = true;
    }
    if (existing.running) {
      existing.et = Math.min(safePt, existing.et + safeDt);
      if (existing.et >= safePt) {
        existing.running = false;
        existing.q = false;
      } else {
        existing.q = true;
      }
    } else if (!input) {
      existing.et = 0;
    }
  }

  existing.prevIn = input;
  existing.in = input;
  mem.timers[key] = existing;
  return existing;
}

export function stepCounter(
  mem: PlcMemory,
  id: string,
  type: 'CTU' | 'CTD',
  pulse: boolean,
  resetOrLoad: boolean,
  pv: number,
): CounterState {
  const key = id.trim().toUpperCase();
  const safePv = Math.max(0, Math.round(Number.isFinite(pv) ? pv : 5));
  const existing = mem.counters[key] ?? {
    type,
    cu: false,
    prevCu: false,
    cd: false,
    prevCd: false,
    r: false,
    ld: false,
    q: false,
    cv: type === 'CTD' ? safePv : 0,
    pv: safePv,
  };

  existing.type = type;
  existing.pv = safePv;

  if (type === 'CTU') {
    if (resetOrLoad) {
      existing.cv = 0;
    } else if (pulse && !existing.prevCu) {
      existing.cv = Math.min(32767, existing.cv + 1);
    }
    existing.prevCu = pulse;
    existing.cu = pulse;
    existing.r = resetOrLoad;
    existing.q = existing.cv >= safePv;
  } else {
    if (resetOrLoad) {
      existing.cv = safePv;
    } else if (pulse && !existing.prevCd) {
      existing.cv = Math.max(-32768, existing.cv - 1);
    }
    existing.prevCd = pulse;
    existing.cd = pulse;
    existing.ld = resetOrLoad;
    existing.q = existing.cv <= 0;
  }

  mem.counters[key] = existing;
  return existing;
}

const VALID_BIT_RE = /^([IQM]\d+\.\d+|[TC]\w*(\.(Q|DN))?|%[IQM]X\d+\.\d+)$/i;
const VALID_OUT_RE = /^([QM]\d+\.\d+|%[QM]X\d+\.\d+)$/i;
const VALID_FB_RE = /^[A-Z_][A-Z0-9_]*$/i;

export function validateLadderRungs(rungs: LadderRung[]): string[] {
  const errors: string[] = [];
  rungs.forEach((rung, idx) => {
    const label = `Rung ${idx + 1}`;
    const checkEl = (el: LadderElement) => {
      const addr = el.address.trim();
      if (!addr) {
        errors.push(`${label}: ${el.type} instruction is missing an address.`);
        return;
      }
      if (el.type === 'NO' || el.type === 'NC') {
        if (!VALID_BIT_RE.test(addr)) {
          errors.push(`${label}: Invalid contact address "${addr}". Use I0.0–I0.7, Q0.0–Q0.7, M0.0–M0.7, T0.Q, or C0.Q.`);
        }
      } else if (el.type === 'OUT' || el.type === 'SET' || el.type === 'RST') {
        if (!VALID_OUT_RE.test(addr)) {
          errors.push(`${label}: Invalid coil address "${addr}". Coils can only write to Q or M addresses (e.g. Q0.0, M0.0).`);
        }
      } else if (el.type === 'TON' || el.type === 'TOF') {
        if (!VALID_FB_RE.test(addr)) {
          errors.push(`${label}: Invalid timer identifier "${addr}". Use names like T0, T1, or T_DELAY.`);
        }
        if (el.presetMs !== undefined && (el.presetMs < 0 || !Number.isFinite(el.presetMs))) {
          errors.push(`${label}: Timer "${addr}" preset must be a non-negative number in ms.`);
        }
      } else if (el.type === 'CTU' || el.type === 'CTD') {
        if (!VALID_FB_RE.test(addr)) {
          errors.push(`${label}: Invalid counter identifier "${addr}". Use names like C0 or C1.`);
        }
        if (el.presetValue !== undefined && (el.presetValue < 0 || !Number.isFinite(el.presetValue))) {
          errors.push(`${label}: Counter "${addr}" preset must be a non-negative integer.`);
        }
      }
    };

    for (const node of rung.nodes) {
      if (node.kind === 'element') {
        checkEl(node.element);
      } else {
        if (node.paths.length < 1) {
          errors.push(`${label}: Empty parallel branch.`);
        }
        for (const path of node.paths) {
          for (const el of path) checkEl(el);
        }
      }
    }
    for (const out of rung.outputs) {
      checkEl(out);
    }
  });
  return errors;
}

function evaluateElement(
  el: LadderElement,
  powerIn: boolean,
  mem: PlcMemory,
  dtMs: number,
  energizedElements: Set<string>,
  errors: string[],
): boolean {
  switch (el.type) {
    case 'NO': {
      const bit = readBit(mem, el.address);
      const pass = powerIn && bit;
      if (pass) energizedElements.add(el.id);
      return pass;
    }
    case 'NC': {
      const bit = readBit(mem, el.address);
      const pass = powerIn && !bit;
      if (pass) energizedElements.add(el.id);
      return pass;
    }
    case 'TON': {
      const st = stepTimer(mem, el.address, 'TON', powerIn, el.presetMs ?? 2000, dtMs);
      if (st.q) energizedElements.add(el.id);
      return st.q;
    }
    case 'TOF': {
      const st = stepTimer(mem, el.address, 'TOF', powerIn, el.presetMs ?? 2000, dtMs);
      if (st.q) energizedElements.add(el.id);
      return st.q;
    }
    case 'CTU': {
      const rst = el.resetAddress ? readBit(mem, el.resetAddress) : false;
      const st = stepCounter(mem, el.address, 'CTU', powerIn, rst, el.presetValue ?? 5);
      if (st.q) energizedElements.add(el.id);
      return st.q;
    }
    case 'CTD': {
      const ld = el.resetAddress ? readBit(mem, el.resetAddress) : false;
      const st = stepCounter(mem, el.address, 'CTD', powerIn, ld, el.presetValue ?? 5);
      if (st.q) energizedElements.add(el.id);
      return st.q;
    }
    case 'OUT': {
      if (!writeBit(mem, el.address, powerIn)) {
        errors.push(`Cannot write output coil to "${el.address}". Use Q or M address.`);
      }
      if (powerIn) energizedElements.add(el.id);
      return powerIn;
    }
    case 'SET': {
      if (powerIn && !writeBit(mem, el.address, true)) {
        errors.push(`Cannot SET address "${el.address}". Use Q or M address.`);
      }
      if (readBit(mem, el.address)) energizedElements.add(el.id);
      return powerIn;
    }
    case 'RST': {
      if (powerIn && !writeBit(mem, el.address, false)) {
        errors.push(`Cannot RST address "${el.address}". Use Q or M address.`);
      }
      if (powerIn) energizedElements.add(el.id);
      return powerIn;
    }
  }
}

export function executeLadderScan(
  rungs: LadderRung[],
  currentMem: PlcMemory,
  dtMs = 50,
): LadderEvalResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mem = cloneMemory(currentMem);
  const energizedElements = new Set<string>();
  const energizedPaths = new Set<string>();
  const energizedRungs = new Set<string>();
  const errors = validateLadderRungs(rungs);

  if (errors.length === 0) {
    for (const rung of rungs) {
      let power = true; // left rail is always hot
      for (const node of rung.nodes) {
        if (node.kind === 'element') {
          power = evaluateElement(node.element, power, mem, dtMs, energizedElements, errors);
        } else {
          let branchOut = false;
          node.paths.forEach((path, pathIdx) => {
            let pathPower = power;
            for (const el of path) {
              pathPower = evaluateElement(el, pathPower, mem, dtMs, energizedElements, errors);
            }
            if (pathPower) {
              energizedPaths.add(`${node.id}:${pathIdx}`);
              branchOut = true;
            }
          });
          power = branchOut;
        }
      }

      if (power) {
        energizedRungs.add(rung.id);
      }

      for (const out of rung.outputs) {
        evaluateElement(out, power, mem, dtMs, energizedElements, errors);
      }
    }
  }

  mem.scanCount += 1;
  mem.elapsedMs += dtMs;
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  mem.lastScanDurationMs = Math.max(0.05, Number((end - start).toFixed(2)));

  return {
    memory: mem,
    energizedElements,
    energizedPaths,
    energizedRungs,
    errors,
  };
}
