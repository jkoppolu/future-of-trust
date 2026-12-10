import { exchange, recoverExponent, exposureYears, certificateCases, negotiate, tlsSteps, sharedSecretExample, paintSteps, tlsKnowledge, kemSteps, migrationScenarios } from './model.mjs';
const $ = id => document.getElementById(id);
const write = (id, text) => { $(id).textContent = text; };
for (const button of document.querySelectorAll('[data-transport]')) button.addEventListener('click', () => {
  const secure = button.dataset.transport === 'https';
  document.querySelectorAll('[data-transport]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  write('observer', secure ? '[encrypted application data + authentication tag]' : 'message=Meet me at 6');
  write('transport-note', secure ? 'HTTPS hides this content and detects tampering when TLS is correctly used and the server identity is verified. Addresses, traffic timing and sizes may still be visible.' : 'HTTP exposes the content and allows an on-path attacker to modify it.');
});
function updateDH() {
  const a = Number($('alice').value), b = Number($('bob').value), r = exchange(a, b);
  write('alice-value', a); write('bob-value', b);
  write('alice-public', `5^${a} mod 23 = ${r.A}`); write('bob-public', `5^${b} mod 23 = ${r.B}`);
  write('alice-secret', `${r.B}^${a} mod 23 = ${r.aliceSecret}`); write('bob-secret', `${r.A}^${b} mod 23 = ${r.bobSecret}`);
  write('dh-result', `Alice has s = ${r.aliceSecret}. Bob has s = ${r.bobSecret}. They exchange A = ${r.A} and B = ${r.B}, and compute s locally.${[r.A, r.B].includes(r.aliceSecret) ? " With these insecure toy values, a public contribution even equals s. This is not a secure parameter choice." : ""}`);
  write('crack-result', 'Try each exponent from 1 to 21 and compare it with A.');
}
['alice', 'bob'].forEach(id => $(id).addEventListener('input', updateDH));
$('crack').addEventListener('click', () => {
  const { A } = exchange(Number($('alice').value), Number($('bob').value));
  const a = recoverExponent(A);
  write('crack-result', `Found it in ${a} guesses: 5^${a} mod 23 = ${A}, so Alice’s private number is ${a}. Tiny groups offer no security.`);
});
$('cert-case').addEventListener('change', () => {
  const result = certificateCases[$('cert-case').value];
  write('cert-result', result.text); $('cert-result').classList.toggle('warning', !result.accepted);
});
let step = 0;
const stepButtons = [...document.querySelectorAll('#tls-steps button')];
function showStep(next) {
  step = Math.max(0, Math.min(tlsSteps.length - 1, next));
  const [name, direction, explanation] = tlsSteps[step];
  const knowledge = tlsKnowledge[step];
  write('tls-question', knowledge.question); write('tls-secret-state', knowledge.secret);
  write('tls-identity-state', knowledge.identity); write('tls-observer-state', knowledge.observer);
  write('tls-name', name); write('tls-direction', direction); write('tls-explanation', explanation); write('step-count', `${step + 1} / ${tlsSteps.length}`);
  stepButtons.forEach((b, i) => { if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('tls-back').disabled = step === 0; $('tls-next').disabled = step === tlsSteps.length - 1;
}
stepButtons.forEach((b, i) => b.addEventListener('click', () => showStep(i)));
$('tls-back').addEventListener('click', () => showStep(step - 1));
$('tls-next').addEventListener('click', () => showStep(step + 1));
function updateTime() {
  const lifetime = Number($('sensitivity').value), attack = Number($('break-year').value), exposure = exposureYears(lifetime, attack);
  write('sensitivity-value', `${lifetime} ${lifetime === 1 ? 'year' : 'years'}`); write('break-value', `${attack} ${attack === 1 ? 'year' : 'years'}`);
  $('secret-duration').style.width = `${lifetime / 30 * 100}%`; $('attack-marker').style.left = `${attack / 30 * 100}%`;
  write('time-result', exposure > 0 ? `Exposure window: ${exposure} ${exposure === 1 ? 'year' : 'years'}. The data would still be sensitive when the assumed attack arrives.` : 'No overlap in this timing model. The assumed attack arrives at or after the end of the chosen secrecy lifetime. This does not establish that the connection is secure.');
}
['sensitivity', 'break-year'].forEach(id => $(id).addEventListener('input', updateTime));
function updateMigration() {
  const classicalBroken = $('quantum-capable').checked, kemBroken = $('kem-broken').checked;
  const r = negotiate({ client: $('client').value, policy: $('policy').value, auth: $('auth').value, classicalBroken, kemBroken });
  write('connection-state', r.connected ? 'Connection established' : 'Connection refused');
  $('confidentiality').classList.toggle('risk', r.connected && !r.confidential);
  $('authentication').classList.toggle('risk', r.connected && !r.authenticated);
  if (!r.connected) {
    write('negotiated', r.reason); write('confidentiality', 'No session'); write('authentication', 'No session');
    write('conf-note', 'This attempted connection sends no application data. Previously recorded sessions are unaffected.');
    write('auth-note', 'No authenticated connection is established. The simulator does not retry with weaker settings.'); return;
  }
  write('negotiated', `Key agreement: ${r.hybrid ? 'X25519 + ML-KEM' : 'X25519 (classical)'}. Authentication: ${r.pqAuth ? 'post-quantum path (ML-DSA model)' : 'classical'}.`);
  write('confidentiality', r.confidential ? 'Protected in this model' : 'Recoverable in this model');
  write('authentication', r.authenticated ? 'Resisted in this model' : 'Forgery possible in this model');
  write('conf-note', !r.confidential ? 'The attacker can recover the session’s key-agreement secret from recorded traffic.' : r.hybrid ? classicalBroken ? 'ML-KEM still protects the combined secret against passive recovery.' : kemBroken ? 'The classical component still protects the combined secret against passive recovery.' : 'Both key-agreement components withstand the modeled attacker.' : 'Classical key agreement withstands the modeled attacker. This session has no post-quantum component.');
  write('auth-note', !r.authenticated ? 'The attacker can forge classical authentication and impersonate the server in a new connection. Hybrid keys alone do not prevent this.' : r.pqAuth ? 'The entire modeled authentication path uses supported PQ signatures. ML-KEM failure does not imply ML-DSA failure.' : 'Classical authentication withstands the modeled attacker.');
}
['client', 'policy', 'auth', 'quantum-capable', 'kem-broken'].forEach(id => $(id).addEventListener('change', updateMigration));
updateDH(); updateTime(); updateMigration();
if ('IntersectionObserver' in window) {
  const links = [...document.querySelectorAll('.chapters a')];
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(e => e.isIntersecting);
    if (!visible.length) return;
    const id = visible[0].target.id;
    links.forEach(a => { if (a.hash === `#${id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }, { rootMargin: '-15% 0px -65% 0px', threshold: 0 });
  document.querySelectorAll('.chapter').forEach(section => observer.observe(section));
}

// The encryption result can finish after another selection; only render the latest choice.
let sharedRequest = 0;
async function updateSharedSecret() {
  const request = ++sharedRequest;
  const same = $('shared-key').value === 'same';
  write('bob-key', same ? 's' : 't');
  write('shared-result', 'Locking the message with a fresh secret…');
  try {
    const result = await sharedSecretExample(same);
    if (request !== sharedRequest) return;
    write('sealed-bytes', result.ciphertext);
    write('unlocked-message', result.message ? `“${result.message}”` : 'Cannot unlock');
    write('shared-result', result.message ? 'Alice has s. Bob has the same s. Bob recovers “Meet me at 6”; Eve only sees the ciphertext.' : 'Alice used s, but Bob tried t. The integrity check fails, so Bob receives no message.');
    $('shared-result').classList.toggle('warning', !result.message);
  } catch {
    if (request !== sharedRequest) return;
    write('shared-result', 'Live encryption is unavailable in this browser. The principle is unchanged: matching secrets unlock the message; a different key does not.');
    write('sealed-bytes', 'Conceptual encrypted message');
    write('unlocked-message', same ? '“Meet me at 6” (illustration)' : 'Cannot unlock (illustration)');
  }
}
$('shared-key').addEventListener('change', updateSharedSecret);
updateSharedSecret();
let paintStep = 0;
function showPaintStep(next) {
  paintStep = Math.max(0, Math.min(paintSteps.length - 1, next));
  const p = paintSteps[paintStep];
  write('paint-count', `${paintStep + 1} / ${paintSteps.length}`);
  for (const person of ['alice', 'bob']) {
    $(`paint-${person}`).style.setProperty('--paint', p[person].color);
    write(`paint-${person}-label`, p[person].label);
    write(`paint-${person}-ingredients`, p[person].ingredients);
  }
  write('paint-public', p.public); write('paint-result', p.result);
  document.querySelectorAll('[data-paint-step]').forEach((button, i) => {
    if (i === paintStep) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
  });
  $('paint-back').disabled = paintStep === 0;
  $('paint-next').disabled = paintStep === paintSteps.length - 1;
}
document.querySelectorAll('[data-paint-step]').forEach(button => button.addEventListener('click', () => showPaintStep(Number(button.dataset.paintStep))));
$('paint-back').addEventListener('click', () => showPaintStep(paintStep - 1));
$('paint-next').addEventListener('click', () => showPaintStep(paintStep + 1));

let kemStep = 0;
function showKemStep(next) {
  kemStep = Math.max(0, Math.min(kemSteps.length - 1, next));
  const k = kemSteps[kemStep];
  for (const name of ['alice', 'bob', 'public', 'result']) write(`kem-${name}`, k[name]);
  write('kem-count', `${kemStep + 1} / ${kemSteps.length}`);
  document.querySelectorAll('[data-kem-step]').forEach((button, i) => {
    if (i === kemStep) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
  });
  $('kem-back').disabled = kemStep === 0;
  $('kem-next').disabled = kemStep === kemSteps.length - 1;
}
document.querySelectorAll('[data-kem-step]').forEach(button => button.addEventListener('click', () => showKemStep(Number(button.dataset.kemStep))));
$('kem-back').addEventListener('click', () => showKemStep(kemStep - 1));
$('kem-next').addEventListener('click', () => showKemStep(kemStep + 1));
const scenarioButtons = [...document.querySelectorAll('[data-scenario]')];
scenarioButtons.forEach(button => button.addEventListener('click', () => {
  const scenario = migrationScenarios[button.dataset.scenario];
  for (const id of ['client', 'policy', 'auth']) $(id).value = scenario[id];
  $('quantum-capable').checked = scenario.classicalBroken; $('kem-broken').checked = scenario.kemBroken;
  write('scenario-question', scenario.prompt);
  scenarioButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  updateMigration();
}));
for (const id of ['client', 'policy', 'auth', 'quantum-capable', 'kem-broken']) $(id).addEventListener('change', () => {
  scenarioButtons.forEach(b => b.setAttribute('aria-pressed', 'false'));
  write('scenario-question', 'Custom experiment: check compatibility first, then assess passive recovery and active impersonation independently.');
});
