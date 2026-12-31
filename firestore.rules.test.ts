import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  validateUserProgressWrite,
  validatePlcProgramWrite,
  mergeUserProgress,
  sanitizeProgress,
  sanitizeDisplayName,
} from './src/utils/userProgressSchema';

const NOW = { _seconds: 1734372000 };
const EARLIER = { _seconds: 1734300000 };

function makeValidPayload(overrides: Record<string, unknown> = {}) {
  return {
    uid: 'user_a',
    displayName: 'Alex Rivera',
    learnerTitle: 'Controls Engineer',
    completedLessonIds: ['plc-01', 'scada-02'],
    completedChallengeIds: ['ch-ld-latch'],
    quizBestScores: {
      'quiz-plc-fundamentals': 80,
      'quiz-ladder-logic': 100,
    },
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeValidProgram(overrides: Record<string, unknown> = {}) {
  return {
    id: 'prog_1',
    ownerId: 'user_a',
    name: 'Motor Latch',
    language: 'st',
    description: 'Start-stop latch',
    plantScene: 'motor',
    code: 'PROGRAM Main\nEND_PROGRAM\n',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const VALID_CTX = {
  authUid: 'user_a',
  emailVerified: true,
  pathUserId: 'user_a',
  pathProgramId: 'prog_1',
  requestTime: NOW,
};

test('accepts valid create and update progress payloads', () => {
  const createRes = validateUserProgressWrite(makeValidPayload(), VALID_CTX);
  assert.equal(createRes.valid, true, createRes.reason);

  const existing = makeValidPayload({ createdAt: EARLIER, updatedAt: EARLIER });
  const updateRes = validateUserProgressWrite(
    makeValidPayload({ createdAt: EARLIER, updatedAt: NOW, completedLessonIds: ['plc-01', 'plc-02'] }),
    { ...VALID_CTX, isUpdate: true, existing },
  );
  assert.equal(updateRes.valid, true, updateRes.reason);
});

test('accepts valid ST and Ladder program payloads', () => {
  assert.equal(validatePlcProgramWrite(makeValidProgram(), VALID_CTX).valid, true);
  assert.equal(
    validatePlcProgramWrite(
      makeValidProgram({ language: 'ladder', code: undefined, rungs: [{ id: 'r1', comment: '', nodes: [], outputs: [] }] }),
      VALID_CTX,
    ).valid,
    true,
  );
});

test('Dirty Dozen 1-2: rejects cross-user UID spoof and body UID mismatch', () => {
  assert.equal(validateUserProgressWrite(makeValidPayload(), { ...VALID_CTX, pathUserId: 'user_b' }).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ uid: 'user_b' }), VALID_CTX).valid, false);
  assert.equal(validatePlcProgramWrite(makeValidProgram({ ownerId: 'user_b' }), VALID_CTX).valid, false);
});

test('Dirty Dozen 3-5: rejects shadow fields (isAdmin, role, email)', () => {
  assert.equal(validateUserProgressWrite(makeValidPayload({ isAdmin: true }), VALID_CTX).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ role: 'admin' }), VALID_CTX).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ email: 'victim@example.com' }), VALID_CTX).valid, false);
});

test('Dirty Dozen 6: rejects unauthenticated and unverified writes', () => {
  assert.equal(validateUserProgressWrite(makeValidPayload(), { ...VALID_CTX, authUid: null }).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload(), { ...VALID_CTX, emailVerified: false }).valid, false);
});

test('Dirty Dozen 7-8: rejects oversized or empty displayName', () => {
  assert.equal(validateUserProgressWrite(makeValidPayload({ displayName: 'A'.repeat(81) }), VALID_CTX).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ displayName: '' }), VALID_CTX).valid, false);
});

test('Dirty Dozen 9-10: rejects unbounded arrays and malformed slug IDs', () => {
  const tooMany = Array.from({ length: 81 }, (_, i) => `plc-${i}`);
  assert.equal(validateUserProgressWrite(makeValidPayload({ completedLessonIds: tooMany }), VALID_CTX).valid, false);
  const tooManyCh = Array.from({ length: 21 }, (_, i) => `ch-${i}`);
  assert.equal(validateUserProgressWrite(makeValidPayload({ completedChallengeIds: tooManyCh }), VALID_CTX).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ completedLessonIds: [123] }), VALID_CTX).valid, false);
  assert.equal(validateUserProgressWrite(makeValidPayload({ completedLessonIds: ['../etc/passwd'] }), VALID_CTX).valid, false);
});

test('Dirty Dozen 11-12: rejects illegal quiz keys, out-of-range scores, and immutable tampers', () => {
  assert.equal(
    validateUserProgressWrite(makeValidPayload({ quizBestScores: { 'legacy-track': 100 } }), VALID_CTX).valid,
    false,
  );
  assert.equal(
    validateUserProgressWrite(makeValidPayload({ quizBestScores: { 'quiz-plc-fundamentals': 150 } }), VALID_CTX).valid,
    false,
  );
  assert.equal(
    validateUserProgressWrite(makeValidPayload({ quizBestScores: { 'quiz-plc-fundamentals': -5 } }), VALID_CTX).valid,
    false,
  );
  assert.equal(validateUserProgressWrite(makeValidPayload({ updatedAt: EARLIER }), VALID_CTX).valid, false);
  const existing = makeValidPayload({ createdAt: EARLIER, updatedAt: EARLIER });
  assert.equal(
    validateUserProgressWrite(makeValidPayload({ createdAt: NOW, updatedAt: NOW }), {
      ...VALID_CTX,
      isUpdate: true,
      existing,
    }).valid,
    false,
  );
  assert.equal(
    validatePlcProgramWrite(makeValidProgram({ code: 'X'.repeat(33000) }), VALID_CTX).valid,
    false,
  );
  assert.equal(
    validatePlcProgramWrite(makeValidProgram({ language: 'ladder', rungs: [] }), {
      ...VALID_CTX,
      isUpdate: true,
      existing: makeValidProgram(),
    }).valid,
    false,
  );
});

test('firestore rules file preserves default-deny catch-all and guards both collections', () => {
  const rulesPath = fs.existsSync('DRAFT_firestore.rules') ? 'DRAFT_firestore.rules' : 'firestore.rules';
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /allow list:\s*if false;/);
  assert.match(rules, /allow delete:\s*if false;/);
  assert.match(rules, /isValidUserProgress\(incoming\(\)\)/);
  assert.match(rules, /isValidPlcProgram\(incoming\(\), programId\)/);
  assert.match(rules, /resource\.data\.ownerId == request\.auth\.uid/);
});

test('sanitizeProgress strips invalid entries and mergeUserProgress keeps highest scores', () => {
  const merged = mergeUserProgress(
    {
      completedLessonIds: ['plc-01', 'bad/id'],
      completedChallengeIds: ['ch-ld-latch'],
      quizBestScores: { 'quiz-plc-fundamentals': 60, 'quiz-scada': 90, 'legacy-track': 100 },
    },
    {
      completedLessonIds: ['plc-02', 'plc-01'],
      completedChallengeIds: [],
      quizBestScores: { 'quiz-plc-fundamentals': 100 },
    },
  );
  assert.deepEqual(merged.completedLessonIds, ['plc-02', 'plc-01']);
  assert.deepEqual(merged.completedChallengeIds, ['ch-ld-latch']);
  assert.deepEqual(merged.quizBestScores, { 'quiz-plc-fundamentals': 100, 'quiz-scada': 90 });
  assert.equal(sanitizeDisplayName('   '), 'Automation Learner');
  assert.equal(
    sanitizeProgress({ completedLessonIds: [], completedChallengeIds: [], quizBestScores: { 'quiz-plc-fundamentals': 140 } })
      .quizBestScores['quiz-plc-fundamentals'],
    100,
  );
});
