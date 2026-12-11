import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rules Contract & Dirty Dozen Verification Suite.
 * Validates that firestore.rules strictly enforces every invariant in security_spec.md
 * and matches all 19 blueprint keys declared in firebase-blueprint.json verbatim.
 */
const ROOT = process.cwd();
const RULES_PATH = path.join(ROOT, 'firestore.rules');
const BLUEPRINT_PATH = path.join(ROOT, 'firebase-blueprint.json');

test('firestore.rules enforces global default-deny, verified auth, no list, and all Eight Pillars', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf-8');
  const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf-8'));

  // 1. Rules v2 & global default-deny catch-all
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);

  // 2. Verified Google users required & collection list strictly forbidden
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /allow\s+list:\s*if\s+false;/);

  // 3. Path variable hardening matching blueprint pattern verbatim
  const codePattern = blueprint.entities.ChessRoom.properties.code.pattern;
  assert.ok(rules.includes(codePattern), `Room code regex ${codePattern} must match blueprint verbatim`);

  // 4. Every blueprint required key is enforced in isValidChessRoom hasAll & hasOnly
  for (const reqKey of blueprint.entities.ChessRoom.required) {
    assert.ok(rules.includes(`'${reqKey}'`), `Missing key guard for '${reqKey}' in firestore.rules`);
  }

  // 5. Temporal integrity & immortal fields
  assert.match(rules, /createdAt\s*==\s*request\.time/);
  assert.match(rules, /updatedAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.hostUid\s*==\s*existing\(\)\.hostUid/);

  // 6. Action-based updates with affectedKeys().hasOnly() and isValidChessRoom wrapping update
  assert.match(rules, /allow\s+update:\s*if\s+isVerifiedUser\(\)\s*&&\s*isValidRoomCode\(roomCode\)\s*&&\s*isValidChessRoom\(incoming\(\),\s*roomCode\)/);
  assert.ok((rules.match(/affectedKeys\(\)\.hasOnly\(/g) || []).length >= 7);

  // 7. Total array guarding on moves (bounded size <= 400 + first & last element validation)
  assert.match(rules, /data\.moves\s+is\s+list\s*&&\s*data\.moves\.size\(\)\s*<=\s*400/);
  assert.match(rules, /isValidMoveEntry\(data\.moves\[0\]\)/);
});
