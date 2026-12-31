import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialMemory, executeLadderScan } from './ladderEngine';
import { parseSt } from './stParser';
import { createStRuntime, executeStScan } from './stInterpreter';
import { formatStCode } from './stFormatter';
import {
  LADDER_SAMPLES,
  PLC_CHALLENGES,
  ST_SAMPLES,
  verifyLadderChallenge,
  verifyStChallenge,
} from './samples';
import type { LadderRung } from './types';

test('Ladder: Motor latching circuit seals in and stops cleanly', () => {
  const sample = LADDER_SAMPLES.find((s) => s.id === 'ld-motor-latch')!;
  let mem = createInitialMemory();

  // Press Start
  mem.inputs['I0.0'] = true;
  mem = executeLadderScan(sample.rungs, mem, 50).memory;
  assert.equal(mem.outputs['Q0.0'], true);

  // Release Start -> stays latched
  mem.inputs['I0.0'] = false;
  mem = executeLadderScan(sample.rungs, mem, 50).memory;
  assert.equal(mem.outputs['Q0.0'], true);

  // Press Stop -> drops out
  mem.inputs['I0.1'] = true;
  mem = executeLadderScan(sample.rungs, mem, 50).memory;
  assert.equal(mem.outputs['Q0.0'], false);
});

test('Ladder: Traffic light cycles Red -> Green -> Yellow -> Red', () => {
  const sample = LADDER_SAMPLES.find((s) => s.id === 'ld-traffic-light')!;
  let mem = createInitialMemory();
  mem.inputs['I0.0'] = true;

  // At 100ms -> Red
  mem = executeLadderScan(sample.rungs, mem, 100).memory;
  assert.equal(mem.outputs['Q0.0'], true);
  assert.equal(mem.outputs['Q0.2'], false);

  // Advance past 3000ms -> Green
  for (let i = 0; i < 31; i++) mem = executeLadderScan(sample.rungs, mem, 100).memory;
  assert.equal(mem.outputs['Q0.0'], false);
  assert.equal(mem.outputs['Q0.2'], true);

  // Advance past 6000ms -> Yellow
  for (let i = 0; i < 31; i++) mem = executeLadderScan(sample.rungs, mem, 100).memory;
  assert.equal(mem.outputs['Q0.1'], true);
  assert.equal(mem.outputs['Q0.2'], false);

  // Advance past 7500ms -> Back to Red
  for (let i = 0; i < 20; i++) mem = executeLadderScan(sample.rungs, mem, 100).memory;
  assert.equal(mem.outputs['Q0.0'], true);
});

test('Ladder: SET/RST and TOF / CTD instructions behave deterministically', () => {
  const rungs: LadderRung[] = [
    {
      id: 'r1',
      comment: 'SET M0.0',
      nodes: [{ kind: 'element', element: { id: 'e1', type: 'NO', address: 'I0.0' } }],
      outputs: [{ id: 'o1', type: 'SET', address: 'M0.0' }],
    },
    {
      id: 'r2',
      comment: 'RST M0.0',
      nodes: [{ kind: 'element', element: { id: 'e2', type: 'NO', address: 'I0.1' } }],
      outputs: [{ id: 'o2', type: 'RST', address: 'M0.0' }],
    },
    {
      id: 'r3',
      comment: 'TOF holds Q0.0 for 500ms',
      nodes: [
        { kind: 'element', element: { id: 'e3', type: 'NO', address: 'M0.0' } },
        { kind: 'element', element: { id: 't1', type: 'TOF', address: 'T_HOLD', presetMs: 500 } },
      ],
      outputs: [{ id: 'o3', type: 'OUT', address: 'Q0.0' }],
    },
  ];
  let mem = createInitialMemory();
  mem.inputs['I0.0'] = true;
  mem = executeLadderScan(rungs, mem, 100).memory;
  assert.equal(mem.memory['M0.0'], true);
  assert.equal(mem.outputs['Q0.0'], true);

  // Release I0.0, pulse reset I0.1 -> M0.0 false, but Q0.0 stays ON via TOF
  mem.inputs['I0.0'] = false;
  mem.inputs['I0.1'] = true;
  mem = executeLadderScan(rungs, mem, 100).memory;
  assert.equal(mem.memory['M0.0'], false);
  assert.equal(mem.outputs['Q0.0'], true);

  // After 4 more scans (total 500ms off delay), Q0.0 turns OFF
  for (let i = 0; i < 4; i++) mem = executeLadderScan(rungs, mem, 100).memory;
  assert.equal(mem.outputs['Q0.0'], false);
});

test('Ladder: Validation rejects coil writing to input address', () => {
  const bad: LadderRung[] = [
    {
      id: 'r1',
      comment: 'bad',
      nodes: [{ kind: 'element', element: { id: 'e1', type: 'NO', address: 'I0.0' } }],
      outputs: [{ id: 'o1', type: 'OUT', address: 'I0.1' }],
    },
  ];
  const res = executeLadderScan(bad, createInitialMemory(), 50);
  assert.ok(res.errors.length > 0);
});

test('ST: All 6 sample programs parse with zero errors', () => {
  for (const sample of ST_SAMPLES) {
    const parsed = parseSt(sample.code);
    assert.equal(parsed.diagnostics.length, 0, `${sample.name} had errors: ${JSON.stringify(parsed.diagnostics)}`);
    assert.ok(parsed.ast);
  }
});

test('ST: Traffic light CASE state machine transitions correctly', () => {
  const sample = ST_SAMPLES.find((s) => s.id === 'st-traffic-light')!;
  const parsed = parseSt(sample.code);
  assert.ok(parsed.ast);
  let mem = createInitialMemory();
  let rt = createStRuntime();
  mem.inputs['I0.0'] = true;

  let res = executeStScan(parsed.ast, mem, rt, 100);
  mem = res.memory; rt = res.runtime;
  assert.equal(res.diagnostics.length, 0);
  assert.equal(mem.outputs['Q0.0'], true); // Red

  for (let i = 0; i < 31; i++) {
    res = executeStScan(parsed.ast, mem, rt, 100);
    mem = res.memory; rt = res.runtime;
  }
  assert.equal(mem.outputs['Q0.2'], true); // Green
});

test('ST: Infinite WHILE loop is halted safely by loop guard', () => {
  const code = `PROGRAM Infinite
  VAR
    x : INT := 0;
  END_VAR
  WHILE TRUE DO
    x := x + 1;
  END_WHILE;
END_PROGRAM`;
  const parsed = parseSt(code);
  assert.ok(parsed.ast);
  const res = executeStScan(parsed.ast, createInitialMemory(), createStRuntime(), 50);
  assert.ok(res.diagnostics.length > 0);
  assert.match(res.diagnostics[0].message, /exceeded/i);
});

test('ST: Parser reports syntax errors with line numbers and flags unsupported constructs', () => {
  const badAssign = parseSt(`PROGRAM P\nVAR x : INT; END_VAR\nx = 5;\nEND_PROGRAM`);
  assert.ok(badAssign.diagnostics.some((d) => d.line === 3 && d.message.includes(':=')));

  const unsupported = parseSt(`PROGRAM P\nVAR a : ARRAY; END_VAR\nEND_PROGRAM`);
  assert.ok(unsupported.diagnostics.some((d) => /not supported/i.test(d.message)));
});

test('ST: FOR loop and user-defined FUNCTION execute properly', () => {
  const code = `FUNCTION DoubleIt : INT
  VAR_INPUT n : INT; END_VAR
  DoubleIt := n * 2;
END_FUNCTION

PROGRAM Main
  VAR
    i : INT := 0;
    sum : INT := 0;
  END_VAR
  sum := 0;
  FOR i := 1 TO 4 DO
    sum := sum + DoubleIt(i);
  END_FOR;
END_PROGRAM`;
  const parsed = parseSt(code);
  assert.equal(parsed.diagnostics.length, 0);
  const res = executeStScan(parsed.ast!, createInitialMemory(), createStRuntime(), 50);
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.memory.vars['sum'], 20);
});

test('ST: Formatter indents nested blocks cleanly', () => {
  const messy = `PROGRAM P\nVAR\nx : BOOL;\nEND_VAR\nIF x THEN\nx := FALSE;\nEND_IF;\nEND_PROGRAM`;
  const formatted = formatStCode(messy);
  assert.ok(formatted.includes('  VAR\n    x : BOOL;\n  END_VAR'));
  assert.ok(formatted.includes('  IF x THEN\n    x := FALSE;\n  END_IF;'));
});

test('Challenges: Matching sample programs pass their challenge verifiers', () => {
  const latchChallenge = PLC_CHALLENGES.find((c) => c.id === 'ch-ld-latch')!;
  const latchSample = LADDER_SAMPLES.find((s) => s.id === 'ld-motor-latch')!;
  const ldRes = verifyLadderChallenge(latchChallenge, latchSample.rungs);
  assert.equal(ldRes.passed, true, JSON.stringify(ldRes.stepResults));

  const pumpChallenge = PLC_CHALLENGES.find((c) => c.id === 'ch-st-pump')!;
  const pumpSample = ST_SAMPLES.find((s) => s.id === 'st-water-level')!;
  const stRes = verifyStChallenge(pumpChallenge, pumpSample.code);
  assert.equal(stRes.passed, true, JSON.stringify(stRes.stepResults));
});

test('Projects: All 8 practical projects have valid Ladder and ST programs', async () => {
  const { PRACTICAL_PROJECTS } = await import('../data/projects');
  const { validateLadderRungs } = await import('./ladderEngine');
  assert.equal(PRACTICAL_PROJECTS.length, 8);
  for (const proj of PRACTICAL_PROJECTS) {
    const ldErrors = validateLadderRungs(proj.ladderRungs);
    assert.equal(ldErrors.length, 0, `${proj.title} Ladder errors: ${ldErrors.join(', ')}`);
    const stParsed = parseSt(proj.stCode);
    assert.equal(stParsed.diagnostics.length, 0, `${proj.title} ST errors: ${JSON.stringify(stParsed.diagnostics)}`);
  }
});
