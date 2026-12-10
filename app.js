import { exchange, recoverExponent, exposureYears, certificateCases, negotiate, tlsSteps } from './model.mjs';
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
  write('dh-result', `Both arrive at ${r.aliceSecret}. The secret itself never crosses the network.`);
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
