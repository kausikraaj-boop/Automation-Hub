import {
  cloneMemory,
  normalizeAddress,
  readBit,
  stepCounter,
  stepTimer,
  writeBit,
} from './ladderEngine';
import type {
  CallArg,
  Expr,
  FunctionBlockDecl,
  FunctionDecl,
  Stmt,
  StProgramAst,
  VarDecl,
} from './stParser';
import type { PlcDiagnostic, PlcMemory } from './types';

type ScalarVal = boolean | number;

interface FbInstance {
  fbType: string;
  scope: Map<string, ScalarVal>;
}

export interface StRuntimeState {
  initialized: boolean;
  vars: Map<string, ScalarVal>;
  varMeta: Map<string, VarDecl>;
  fbInstances: Map<string, FbInstance>;
}

export interface StScanResult {
  memory: PlcMemory;
  runtime: StRuntimeState;
  diagnostics: PlcDiagnostic[];
}

const MAX_STEPS_PER_SCAN = 50_000;
const MAX_LOOP_ITERATIONS = 10_000;
const MAX_CALL_DEPTH = 16;

const BUILTIN_FB_TYPES = new Set(['TON', 'TOF', 'TP', 'CTU', 'CTD']);
const SCALAR_TYPES = new Set(['BOOL', 'INT', 'DINT', 'REAL', 'TIME']);

class RuntimeError extends Error {
  line: number;
  column: number;
  constructor(message: string, line: number, column: number) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

class ExitSignal {}
class ReturnSignal {}

export function createStRuntime(): StRuntimeState {
  return {
    initialized: false,
    vars: new Map(),
    varMeta: new Map(),
    fbInstances: new Map(),
  };
}

function defaultForType(dataType: string): ScalarVal {
  if (dataType.toUpperCase() === 'BOOL') return false;
  return 0;
}

function coerceValue(val: ScalarVal, dataType: string): ScalarVal {
  const dt = dataType.toUpperCase();
  if (dt === 'BOOL') return Boolean(val);
  if (dt === 'INT') return Math.trunc(Number(val));
  if (dt === 'DINT' || dt === 'TIME') return Math.trunc(Number(val));
  if (dt === 'REAL') return Number(val);
  return val;
}

function mapConvenienceAlias(upperName: string): string | null {
  if (/^[IQM]\d+_\d+$/.test(upperName)) {
    return upperName.replace('_', '.');
  }
  if (/^(IW|QW)\d+$/.test(upperName)) {
    return upperName;
  }
  return null;
}

export function executeStScan(
  ast: StProgramAst,
  currentMem: PlcMemory,
  prevRuntime: StRuntimeState,
  dtMs = 50,
): StScanResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mem = cloneMemory(currentMem);
  const runtime: StRuntimeState = {
    initialized: prevRuntime.initialized,
    vars: new Map(prevRuntime.vars),
    varMeta: new Map(prevRuntime.varMeta),
    fbInstances: new Map(
      Array.from(prevRuntime.fbInstances.entries()).map(([k, v]) => [
        k,
        { fbType: v.fbType, scope: new Map(v.scope) },
      ]),
    ),
  };

  const diagnostics: PlcDiagnostic[] = [];
  const fnMap = new Map<string, FunctionDecl>();
  for (const fn of ast.functions) fnMap.set(fn.name.toUpperCase(), fn);
  const fbMap = new Map<string, FunctionBlockDecl>();
  for (const fb of ast.functionBlocks) fbMap.set(fb.name.toUpperCase(), fb);

  let steps = 0;
  let callDepth = 0;

  const tick = (line: number, column: number) => {
    steps += 1;
    if (steps > MAX_STEPS_PER_SCAN) {
      throw new RuntimeError(
        `Execution limit exceeded (${MAX_STEPS_PER_SCAN} steps in one scan). Check for an infinite loop.`,
        line,
        column,
      );
    }
  };

  const readAddress = (rawAddr: string): ScalarVal => {
    const addr = normalizeAddress(rawAddr);
    if (addr.startsWith('IW')) return mem.analogInputs[addr] ?? 0;
    if (addr.startsWith('QW')) return mem.analogOutputs[addr] ?? 0;
    return readBit(mem, addr);
  };

  const writeAddress = (rawAddr: string, val: ScalarVal, line: number, column: number) => {
    const addr = normalizeAddress(rawAddr);
    if (addr.startsWith('QW')) {
      mem.analogOutputs[addr] = Math.trunc(Number(val));
      return;
    }
    if (addr.startsWith('IW') || addr.startsWith('I')) {
      throw new RuntimeError(`Cannot write to read-only input address "${rawAddr}".`, line, column);
    }
    if (!writeBit(mem, addr, Boolean(val))) {
      throw new RuntimeError(`Cannot write to address "${rawAddr}".`, line, column);
    }
  };

  const readVar = (name: string, localScope: Map<string, ScalarVal> | null, line: number, column: number): ScalarVal => {
    const upper = name.toUpperCase();
    if (localScope && localScope.has(upper)) return localScope.get(upper)!;
    if (runtime.vars.has(upper)) {
      const meta = runtime.varMeta.get(upper);
      if (meta?.address) {
        const synced = readAddress(meta.address);
        runtime.vars.set(upper, coerceValue(synced, meta.dataType));
        return runtime.vars.get(upper)!;
      }
      return runtime.vars.get(upper)!;
    }
    const alias = mapConvenienceAlias(upper);
    if (alias) return readAddress(alias);
    throw new RuntimeError(`Undeclared identifier "${name}". Declare it in a VAR block or use %IX0.0 / I0_0.`, line, column);
  };

  const writeVar = (
    name: string,
    val: ScalarVal,
    localScope: Map<string, ScalarVal> | null,
    localMeta: Map<string, VarDecl> | null,
    line: number,
    column: number,
  ) => {
    const upper = name.toUpperCase();
    if (localScope && localScope.has(upper)) {
      const dt = localMeta?.get(upper)?.dataType ?? 'REAL';
      localScope.set(upper, coerceValue(val, dt));
      return;
    }
    if (runtime.vars.has(upper)) {
      const meta = runtime.varMeta.get(upper);
      const coerced = meta ? coerceValue(val, meta.dataType) : val;
      runtime.vars.set(upper, coerced);
      if (meta?.address) {
        writeAddress(meta.address, coerced, line, column);
      }
      return;
    }
    const alias = mapConvenienceAlias(upper);
    if (alias) {
      writeAddress(alias, val, line, column);
      return;
    }
    throw new RuntimeError(`Cannot assign to undeclared variable "${name}". Declare it in a VAR block first.`, line, column);
  };

  const invokeBuiltinFb = (instName: string, fbType: string, args: CallArg[], localScope: Map<string, ScalarVal> | null, localMeta: Map<string, VarDecl> | null, line: number, column: number) => {
    const key = instName.toUpperCase();
    const argMap = new Map<string, ScalarVal>();
    const outBindings: { param: string; targetExpr: Expr }[] = [];
    for (const arg of args) {
      if (arg.isOutput && arg.name) {
        outBindings.push({ param: arg.name.toUpperCase(), targetExpr: arg.value });
      } else if (arg.name) {
        argMap.set(arg.name.toUpperCase(), evalExpr(arg.value, localScope));
      } else {
        throw new RuntimeError(`Function block "${instName}" expects named parameters (e.g. IN := Start, PT := T#2s).`, line, column);
      }
    }

    if (fbType === 'TON' || fbType === 'TOF' || fbType === 'TP') {
      const existing = mem.timers[key];
      const inVal = argMap.has('IN') ? Boolean(argMap.get('IN')) : (existing?.in ?? false);
      const ptVal = argMap.has('PT') ? Number(argMap.get('PT')) : (existing?.pt ?? 1000);
      const st = stepTimer(mem, key, fbType, inVal, ptVal, dtMs);
      for (const b of outBindings) {
        if (b.targetExpr.kind === 'var') {
          if (b.param === 'Q') writeVar(b.targetExpr.name, st.q, localScope, localMeta, line, column);
          if (b.param === 'ET') writeVar(b.targetExpr.name, st.et, localScope, localMeta, line, column);
        }
      }
      return;
    }

    if (fbType === 'CTU' || fbType === 'CTD') {
      const existing = mem.counters[key];
      const pulse = fbType === 'CTU'
        ? (argMap.has('CU') ? Boolean(argMap.get('CU')) : (existing?.cu ?? false))
        : (argMap.has('CD') ? Boolean(argMap.get('CD')) : (existing?.cd ?? false));
      const rst = fbType === 'CTU'
        ? (argMap.has('R') ? Boolean(argMap.get('R')) : (existing?.r ?? false))
        : (argMap.has('LD') ? Boolean(argMap.get('LD')) : (existing?.ld ?? false));
      const pv = argMap.has('PV') ? Number(argMap.get('PV')) : (existing?.pv ?? 5);
      const st = stepCounter(mem, key, fbType, pulse, rst, pv);
      for (const b of outBindings) {
        if (b.targetExpr.kind === 'var') {
          if (b.param === 'Q') writeVar(b.targetExpr.name, st.q, localScope, localMeta, line, column);
          if (b.param === 'CV') writeVar(b.targetExpr.name, st.cv, localScope, localMeta, line, column);
        }
      }
    }
  };

  const invokeUserFunction = (fn: FunctionDecl, args: CallArg[], callerScope: Map<string, ScalarVal> | null, line: number, column: number): ScalarVal => {
    if (callDepth >= MAX_CALL_DEPTH) {
      throw new RuntimeError(`Maximum call depth (${MAX_CALL_DEPTH}) exceeded calling "${fn.name}".`, line, column);
    }
    callDepth += 1;
    try {
      const scope = new Map<string, ScalarVal>();
      const meta = new Map<string, VarDecl>();
      const inputs: VarDecl[] = [];
      for (const v of fn.vars) {
        const u = v.name.toUpperCase();
        meta.set(u, v);
        scope.set(u, v.initializer ? coerceValue(evalExpr(v.initializer, callerScope), v.dataType) : defaultForType(v.dataType));
        if (v.section === 'VAR_INPUT') inputs.push(v);
      }
      scope.set(fn.name.toUpperCase(), defaultForType(fn.returnType));
      args.forEach((arg, idx) => {
        const val = evalExpr(arg.value, callerScope);
        if (arg.name) {
          const u = arg.name.toUpperCase();
          scope.set(u, coerceValue(val, meta.get(u)?.dataType ?? 'REAL'));
        } else if (inputs[idx]) {
          const u = inputs[idx].name.toUpperCase();
          scope.set(u, coerceValue(val, inputs[idx].dataType));
        }
      });
      try {
        for (const s of fn.body) execStmt(s, scope, meta);
      } catch (sig) {
        if (!(sig instanceof ReturnSignal)) throw sig;
      }
      return scope.get(fn.name.toUpperCase()) ?? defaultForType(fn.returnType);
    } finally {
      callDepth -= 1;
    }
  };

  const invokeUserFb = (inst: FbInstance, fb: FunctionBlockDecl, args: CallArg[], callerScope: Map<string, ScalarVal> | null, callerMeta: Map<string, VarDecl> | null, line: number, column: number) => {
    if (callDepth >= MAX_CALL_DEPTH) {
      throw new RuntimeError(`Maximum call depth (${MAX_CALL_DEPTH}) exceeded calling "${fb.name}".`, line, column);
    }
    callDepth += 1;
    try {
      const meta = new Map<string, VarDecl>();
      const inputs: VarDecl[] = [];
      for (const v of fb.vars) {
        meta.set(v.name.toUpperCase(), v);
        if (v.section === 'VAR_INPUT') inputs.push(v);
      }
      const outs: { param: string; target: Expr }[] = [];
      args.forEach((arg, idx) => {
        if (arg.isOutput && arg.name) {
          outs.push({ param: arg.name.toUpperCase(), target: arg.value });
        } else {
          const val = evalExpr(arg.value, callerScope);
          if (arg.name) {
            const u = arg.name.toUpperCase();
            inst.scope.set(u, coerceValue(val, meta.get(u)?.dataType ?? 'REAL'));
          } else if (inputs[idx]) {
            const u = inputs[idx].name.toUpperCase();
            inst.scope.set(u, coerceValue(val, inputs[idx].dataType));
          }
        }
      });
      try {
        for (const s of fb.body) execStmt(s, inst.scope, meta);
      } catch (sig) {
        if (!(sig instanceof ReturnSignal)) throw sig;
      }
      for (const o of outs) {
        if (o.target.kind === 'var' && inst.scope.has(o.param)) {
          writeVar(o.target.name, inst.scope.get(o.param)!, callerScope, callerMeta, line, column);
        }
      }
    } finally {
      callDepth -= 1;
    }
  };

  function evalExpr(expr: Expr, localScope: Map<string, ScalarVal> | null): ScalarVal {
    tick(expr.line, expr.column);
    switch (expr.kind) {
      case 'literal':
        return expr.value;
      case 'address':
        return readAddress(expr.address);
      case 'var':
        return readVar(expr.name, localScope, expr.line, expr.column);
      case 'member': {
        const objKey = expr.object.toUpperCase();
        const propKey = expr.property.toUpperCase();
        if (objKey in mem.timers) {
          const t = mem.timers[objKey];
          if (propKey === 'Q') return t.q;
          if (propKey === 'ET') return t.et;
          if (propKey === 'PT') return t.pt;
          if (propKey === 'IN') return t.in;
        }
        if (objKey in mem.counters) {
          const c = mem.counters[objKey];
          if (propKey === 'Q') return c.q;
          if (propKey === 'CV') return c.cv;
          if (propKey === 'PV') return c.pv;
          if (propKey === 'CU') return c.cu;
          if (propKey === 'CD') return c.cd;
        }
        const fbInst = runtime.fbInstances.get(objKey);
        if (fbInst) {
          if (fbInst.scope.has(propKey)) return fbInst.scope.get(propKey)!;
          if (BUILTIN_FB_TYPES.has(fbInst.fbType)) {
            return propKey === 'Q' || propKey === 'IN' ? false : 0;
          }
        }
        throw new RuntimeError(`Unknown member "${expr.object}.${expr.property}".`, expr.line, expr.column);
      }
      case 'unary': {
        const v = evalExpr(expr.operand, localScope);
        if (expr.op === 'NOT') return !Boolean(v);
        if (expr.op === '-') return -Number(v);
        return +Number(v);
      }
      case 'binary': {
        const l = evalExpr(expr.left, localScope);
        const r = evalExpr(expr.right, localScope);
        switch (expr.op) {
          case 'AND':
            return Boolean(l) && Boolean(r);
          case 'OR':
            return Boolean(l) || Boolean(r);
          case 'XOR':
            return Boolean(l) !== Boolean(r);
          case '=':
            return l === r || Number(l) === Number(r);
          case '<>':
            return l !== r && Number(l) !== Number(r);
          case '<':
            return Number(l) < Number(r);
          case '<=':
            return Number(l) <= Number(r);
          case '>':
            return Number(l) > Number(r);
          case '>=':
            return Number(l) >= Number(r);
          case '+':
            return Number(l) + Number(r);
          case '-':
            return Number(l) - Number(r);
          case '*':
            return Number(l) * Number(r);
          case '/': {
            const denom = Number(r);
            if (denom === 0) throw new RuntimeError('Division by zero.', expr.line, expr.column);
            return Number(l) / denom;
          }
          case 'MOD': {
            const denom = Number(r);
            if (denom === 0) throw new RuntimeError('Modulo by zero.', expr.line, expr.column);
            return Math.trunc(Number(l)) % Math.trunc(denom);
          }
        }
        throw new RuntimeError(`Unsupported operator "${expr.op}".`, expr.line, expr.column);
      }
      case 'call': {
        const upper = expr.callee.toUpperCase();
        const vals = expr.args.map((a) => evalExpr(a.value, localScope));
        switch (upper) {
          case 'ABS':
            return Math.abs(Number(vals[0] ?? 0));
          case 'MIN':
            return Math.min(...vals.map((v) => Number(v)));
          case 'MAX':
            return Math.max(...vals.map((v) => Number(v)));
          case 'SEL':
            return Boolean(vals[0]) ? (vals[2] ?? 0) : (vals[1] ?? 0);
          case 'LIMIT':
            return Math.max(Number(vals[0] ?? 0), Math.min(Number(vals[2] ?? 0), Number(vals[1] ?? 0)));
          case 'INT_TO_REAL':
          case 'TIME_TO_INT':
            return Number(vals[0] ?? 0);
          case 'REAL_TO_INT':
            return Math.round(Number(vals[0] ?? 0));
        }
        const userFn = fnMap.get(upper);
        if (userFn) return invokeUserFunction(userFn, expr.args, localScope, expr.line, expr.column);
        throw new RuntimeError(`Unknown function "${expr.callee}".`, expr.line, expr.column);
      }
    }
  }

  function execStmt(stmt: Stmt, localScope: Map<string, ScalarVal> | null, localMeta: Map<string, VarDecl> | null) {
    tick(stmt.line, stmt.column);
    switch (stmt.kind) {
      case 'assign': {
        const val = evalExpr(stmt.value, localScope);
        if (stmt.target.startsWith('%')) {
          writeAddress(stmt.target, val, stmt.line, stmt.column);
          return;
        }
        if (stmt.member) {
          const objKey = stmt.target.toUpperCase();
          const propKey = stmt.member.toUpperCase();
          const inst = runtime.fbInstances.get(objKey);
          if (inst && !BUILTIN_FB_TYPES.has(inst.fbType)) {
            inst.scope.set(propKey, val);
            return;
          }
          if (objKey in mem.timers && propKey === 'PT') {
            mem.timers[objKey].pt = Math.max(0, Math.round(Number(val)));
            return;
          }
          throw new RuntimeError(`Cannot directly assign "${stmt.target}.${stmt.member}". Pass inputs via "${stmt.target}(...)".`, stmt.line, stmt.column);
        }
        writeVar(stmt.target, val, localScope, localMeta, stmt.line, stmt.column);
        return;
      }
      case 'call_stmt': {
        const key = stmt.callee.toUpperCase();
        const inst = runtime.fbInstances.get(key);
        if (inst) {
          if (BUILTIN_FB_TYPES.has(inst.fbType)) {
            invokeBuiltinFb(stmt.callee, inst.fbType, stmt.args, localScope, localMeta, stmt.line, stmt.column);
            return;
          }
          const fbDecl = fbMap.get(inst.fbType);
          if (fbDecl) {
            invokeUserFb(inst, fbDecl, stmt.args, localScope, localMeta, stmt.line, stmt.column);
            return;
          }
        }
        const fnDecl = fnMap.get(key);
        if (fnDecl) {
          invokeUserFunction(fnDecl, stmt.args, localScope, stmt.line, stmt.column);
          return;
        }
        throw new RuntimeError(`Unknown function block "${stmt.callee}". Declare it in VAR (e.g. T1 : TON;).`, stmt.line, stmt.column);
      }
      case 'if': {
        for (const br of stmt.branches) {
          if (Boolean(evalExpr(br.cond, localScope))) {
            for (const s of br.body) execStmt(s, localScope, localMeta);
            return;
          }
        }
        for (const s of stmt.elseBody) execStmt(s, localScope, localMeta);
        return;
      }
      case 'case': {
        const target = Number(evalExpr(stmt.expr, localScope));
        for (const c of stmt.cases) {
          const matched = c.values.some((v) => {
            const from = Number(evalExpr(v.from, localScope));
            if (v.to) {
              const to = Number(evalExpr(v.to, localScope));
              return target >= from && target <= to;
            }
            return target === from;
          });
          if (matched) {
            for (const s of c.body) execStmt(s, localScope, localMeta);
            return;
          }
        }
        for (const s of stmt.elseBody) execStmt(s, localScope, localMeta);
        return;
      }
      case 'for': {
        const from = Math.trunc(Number(evalExpr(stmt.from, localScope)));
        const to = Math.trunc(Number(evalExpr(stmt.to, localScope)));
        const by = stmt.by ? Math.trunc(Number(evalExpr(stmt.by, localScope))) : 1;
        if (by === 0) throw new RuntimeError('FOR loop BY step cannot be 0.', stmt.line, stmt.column);
        let iters = 0;
        for (let i = from; by > 0 ? i <= to : i >= to; i += by) {
          iters += 1;
          if (iters > MAX_LOOP_ITERATIONS) {
            throw new RuntimeError(`FOR loop exceeded ${MAX_LOOP_ITERATIONS} iterations.`, stmt.line, stmt.column);
          }
          writeVar(stmt.variable, i, localScope, localMeta, stmt.line, stmt.column);
          try {
            for (const s of stmt.body) execStmt(s, localScope, localMeta);
          } catch (sig) {
            if (sig instanceof ExitSignal) break;
            throw sig;
          }
        }
        return;
      }
      case 'while': {
        let iters = 0;
        while (Boolean(evalExpr(stmt.cond, localScope))) {
          iters += 1;
          if (iters > MAX_LOOP_ITERATIONS) {
            throw new RuntimeError(`WHILE loop exceeded ${MAX_LOOP_ITERATIONS} iterations. Check termination condition.`, stmt.line, stmt.column);
          }
          try {
            for (const s of stmt.body) execStmt(s, localScope, localMeta);
          } catch (sig) {
            if (sig instanceof ExitSignal) break;
            throw sig;
          }
        }
        return;
      }
      case 'repeat': {
        let iters = 0;
        do {
          iters += 1;
          if (iters > MAX_LOOP_ITERATIONS) {
            throw new RuntimeError(`REPEAT loop exceeded ${MAX_LOOP_ITERATIONS} iterations.`, stmt.line, stmt.column);
          }
          try {
            for (const s of stmt.body) execStmt(s, localScope, localMeta);
          } catch (sig) {
            if (sig instanceof ExitSignal) break;
            throw sig;
          }
        } while (!Boolean(evalExpr(stmt.until, localScope)));
        return;
      }
      case 'exit':
        throw new ExitSignal();
      case 'return':
        throw new ReturnSignal();
    }
  }

  try {
    // Register / initialize declarations on first scan
    if (!runtime.initialized) {
      for (const v of ast.vars) {
        const upper = v.name.toUpperCase();
        const dt = v.dataType.toUpperCase();
        runtime.varMeta.set(upper, v);
        if (BUILTIN_FB_TYPES.has(dt)) {
          runtime.fbInstances.set(upper, { fbType: dt, scope: new Map() });
          if (dt === 'TON' || dt === 'TOF' || dt === 'TP') {
            if (!(upper in mem.timers)) {
              mem.timers[upper] = { type: dt as 'TON' | 'TOF' | 'TP', in: false, prevIn: false, q: false, et: 0, pt: 1000, running: false };
            }
          } else {
            if (!(upper in mem.counters)) {
              mem.counters[upper] = { type: dt as 'CTU' | 'CTD', cu: false, prevCu: false, cd: false, prevCd: false, r: false, ld: false, q: false, cv: 0, pv: 5 };
            }
          }
        } else if (fbMap.has(dt)) {
          const decl = fbMap.get(dt)!;
          const scope = new Map<string, ScalarVal>();
          for (const fv of decl.vars) {
            scope.set(fv.name.toUpperCase(), fv.initializer ? coerceValue(evalExpr(fv.initializer, null), fv.dataType) : defaultForType(fv.dataType));
          }
          runtime.fbInstances.set(upper, { fbType: dt, scope });
        } else if (SCALAR_TYPES.has(dt)) {
          const init = v.initializer ? coerceValue(evalExpr(v.initializer, null), dt) : defaultForType(dt);
          runtime.vars.set(upper, init);
        } else {
          throw new RuntimeError(`Unsupported data type "${v.dataType}" for "${v.name}".`, v.line, v.column);
        }
      }
      runtime.initialized = true;
    }

    // Sync bound inputs into runtime vars before scan
    for (const [upper, meta] of runtime.varMeta.entries()) {
      if (meta.address && (meta.address.startsWith('%I') || meta.section === 'VAR_INPUT')) {
        runtime.vars.set(upper, coerceValue(readAddress(meta.address), meta.dataType));
      }
    }

    // Execute body
    try {
      for (const stmt of ast.body) execStmt(stmt, null, null);
    } catch (sig) {
      if (!(sig instanceof ReturnSignal)) throw sig;
    }

    // Sync bound outputs and watch table vars
    const watchVars: Record<string, boolean | number> = {};
    for (const [upper, val] of runtime.vars.entries()) {
      const meta = runtime.varMeta.get(upper);
      const displayName = meta?.name ?? upper;
      watchVars[displayName] = val;
      if (meta?.address && (meta.address.startsWith('%Q') || meta.address.startsWith('%M'))) {
        writeAddress(meta.address, val, meta.line, meta.column);
      }
    }
    mem.vars = watchVars;
  } catch (err) {
    if (err instanceof RuntimeError) {
      diagnostics.push({
        line: err.line,
        column: err.column,
        message: err.message,
        severity: 'error',
      });
    } else {
      diagnostics.push({
        line: 1,
        column: 1,
        message: err instanceof Error ? err.message : 'Unexpected runtime error.',
        severity: 'error',
      });
    }
  }

  mem.scanCount += 1;
  mem.elapsedMs += dtMs;
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  mem.lastScanDurationMs = Math.max(0.05, Number((end - start).toFixed(2)));

  return { memory: mem, runtime, diagnostics };
}
