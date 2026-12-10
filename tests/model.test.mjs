import test from 'node:test';
import assert from 'node:assert/strict';
import { modPow, exchange, recoverExponent, exposureYears, certificateCases, negotiate, tlsSteps } from '../model.mjs';
test('known Diffie–Hellman example gives A=8, B=19, secret=2', () => assert.deepEqual(exchange(6, 15), { A: 8, B: 19, aliceSecret: 2, bobSecret: 2 }));
test('every selectable private-number pair agrees and can be cracked', () => {
  for (let a = 1; a <= 21; a++) for (let b = 1; b <= 21; b++) {
    const r = exchange(a, b); assert.equal(r.aliceSecret, r.bobSecret); assert.equal(recoverExponent(r.A), a);
  }
});
test('modular exponentiation stays exact beyond Number exponentiation precision', () => {
  assert.equal(modPow(5, 21, 23), 14); assert.equal(modPow(5, 0, 23), 1); assert.throws(() => modPow(5, -1, 23), RangeError); assert.throws(() => exchange(0, 1), RangeError);
});
test('certificate copies and invalid chains do not authenticate', () => {
  assert.equal(certificateCases.valid.accepted, true);
  for (const name of ['name', 'expired', 'untrusted', 'stolen']) assert.equal(certificateCases[name].accepted, false);
});
test('timeline handles overlap, equality and attacks after sensitivity ends', () => {
  assert.equal(exposureYears(15, 10), 5); assert.equal(exposureYears(10, 10), 0); assert.equal(exposureYears(5, 15), 0);
});
test('migration matrix covers every policy, client and attacker combination', () => {
  let cases = 0;
  for (const client of ['legacy', 'hybrid', 'full']) for (const policy of ['classical', 'prefer', 'require']) for (const auth of ['classical', 'prefer', 'require']) for (const classicalBroken of [false, true]) for (const kemBroken of [false, true]) {
    const r = negotiate({ client, policy, auth, classicalBroken, kemBroken }); cases++;
    const refused = (policy === 'require' && client === 'legacy') || (auth === 'require' && client !== 'full');
    assert.equal(r.connected, !refused);
    if (!refused) {
      assert.equal(r.hybrid, policy !== 'classical' && client !== 'legacy');
      assert.equal(r.pqAuth, auth !== 'classical' && client === 'full');
      assert.equal(r.confidential, !classicalBroken || (r.hybrid && !kemBroken));
      assert.equal(r.authenticated, !classicalBroken || r.pqAuth);
    }
  }
  assert.equal(cases, 108);
});
test('hybrid confidentiality survives a classical break while authentication fails', () => {
  const r = negotiate({ client: 'hybrid', policy: 'prefer', auth: 'classical', classicalBroken: true });
  assert.equal(r.confidential, true); assert.equal(r.authenticated, false);
});
test('ML-KEM failure alone neither breaks hybrid secrecy nor ML-DSA authentication', () => {
  const r = negotiate({ client: 'full', policy: 'require', auth: 'require', kemBroken: true });
  assert.equal(r.confidential, true); assert.equal(r.authenticated, true);
});
test('dual key-agreement compromise loses secrecy even with PQ authentication', () => {
  const r = negotiate({ client: 'full', policy: 'require', auth: 'require', classicalBroken: true, kemBroken: true });
  assert.equal(r.confidential, false); assert.equal(r.authenticated, true);
});
test('invalid capabilities fail explicitly', () => assert.throws(() => negotiate({client:'unknown',policy:'prefer',auth:'classical'}), RangeError));
test('TLS step order distinguishes certificates, proof and Finished', () => {
  assert.deepEqual(tlsSteps.map(s => s[0]), ['ClientHello','ServerHello','EncryptedExtensions','Certificate','CertificateVerify','Server Finished','Client Finished','Application data']);
});

test('the shared-secret example unlocks only with the matching key', async () => {
  const { sharedSecretExample } = await import('../model.mjs');
  const same = await sharedSecretExample(true), different = await sharedSecretExample(false);
  assert.equal(same.message, 'Meet me at 6');
  assert.equal(different.message, null);
  assert.notEqual(same.ciphertext, different.ciphertext);
  assert.ok(!same.ciphertext.includes('Meet me'));
});
