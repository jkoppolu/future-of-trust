// Teaching models only. Do not use these routines as cryptographic primitives.
export function modPow(base, exponent, modulus) {
  if (![base, exponent, modulus].every(Number.isSafeInteger) || base < 0 || exponent < 0 || modulus < 2) throw new RangeError('Expected non-negative integers and modulus >= 2');
  let result = 1n, b = BigInt(base) % BigInt(modulus), e = BigInt(exponent), m = BigInt(modulus);
  while (e > 0n) { if (e & 1n) result = result * b % m; b = b * b % m; e >>= 1n; }
  return Number(result);
}
export function exchange(a, b) {
  if (![a, b].every(n => Number.isInteger(n) && n >= 1 && n <= 21)) throw new RangeError('Toy exponents must be from 1 to 21');
  const A = modPow(5, a, 23), B = modPow(5, b, 23);
  return { A, B, aliceSecret: modPow(B, a, 23), bobSecret: modPow(A, b, 23) };
}
export function recoverExponent(publicValue) {
  for (let a = 1; a <= 21; a++) if (modPow(5, a, 23) === publicValue) return a;
  return null;
}
export function exposureYears(lifetime, attack) { return Math.max(0, lifetime - attack); }
export const certificateCases = {
  valid: { accepted: true, text: 'Accepted in this model: trusted chain, matching name, valid dates and proof of the private key.' },
  name: { accepted: false, text: 'Rejected: a valid signature for another domain does not authenticate example.com.' },
  expired: { accepted: false, text: 'Rejected: the certificate is outside its validity period.' },
  untrusted: { accepted: false, text: 'Rejected: no valid path to a root in the browser’s trust store.' },
  stolen: { accepted: false, text: 'Rejected: a copied certificate is public information. The impostor cannot produce the handshake signature without the private key.' }
};
export function negotiate({ client, policy, auth, classicalBroken = false, kemBroken = false }) {
  if (!['legacy', 'hybrid', 'full'].includes(client) || !['classical', 'prefer', 'require'].includes(policy) || !['classical', 'prefer', 'require'].includes(auth)) throw new RangeError('Unknown policy or capability');
  if (policy === 'require' && client === 'legacy') return { connected: false, reason: 'No shared key-agreement group. This client cannot perform the required hybrid exchange.' };
  if (auth === 'require' && client !== 'full') return { connected: false, reason: 'No compatible authentication path. This client cannot validate the required PQ signatures and chain.' };
  const hybrid = policy !== 'classical' && client !== 'legacy';
  const pqAuth = auth !== 'classical' && client === 'full';
  return { connected: true, hybrid, pqAuth, confidential: hybrid ? !(classicalBroken && kemBroken) : !classicalBroken, authenticated: pqAuth || !classicalBroken };
}
export const tlsSteps = [
  ['ClientHello', 'Browser to server · visible on the network', 'The browser offers versions, algorithms and an ephemeral public key share.'],
  ['ServerHello', 'Server to browser · visible on the network', 'The server selects compatible parameters and sends its public share. Both sides compute the shared secret and derive handshake keys. Identity is not yet verified.'],
  ['EncryptedExtensions', 'Server to browser · encrypted with handshake keys', 'The server confirms other negotiated settings. Messages after ServerHello are encrypted, but encryption alone has not yet proved who the server is.'],
  ['Certificate', 'Server to browser · encrypted with handshake keys', 'The server sends its certificate chain. The browser validates the chain and requested domain name. Public certificates do not contain private keys.'],
  ['CertificateVerify', 'Server to browser · encrypted with handshake keys', 'A signature binds the server’s certificate key to this handshake transcript. The browser verifies proof of possession of the private key.'],
  ['Server Finished', 'Server to browser · encrypted with handshake keys', 'A key-derived authentication code checks the transcript and confirms the server’s handshake keys. The browser must verify it.'],
  ['Client Finished', 'Browser to server · encrypted with handshake keys', 'The browser sends its own transcript authentication code. This confirms key possession, not the browser user’s identity. The server verifies it.'],
  ['Application data', 'Both directions · encrypted with application keys', 'Separately derived symmetric keys protect application records for confidentiality and integrity. In this simplified flow, both sides have completed the handshake.']
];

// Fresh throwaway keys for a fixed, local-only educational message.
export async function sharedSecretExample(matching) {
  const subtle = globalThis.crypto.subtle;
  const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, new TextEncoder().encode('Meet me at 6'));
  const bobKey = matching ? key : await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let message = null;
  try { message = new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, bobKey, encrypted)); }
  catch (error) { if (error.name !== 'OperationError') throw error; }
  return { message, ciphertext: [...new Uint8Array(encrypted)].map(n => n.toString(16).padStart(2, '0')).join(' ') };
}
export const paintSteps = [
  {
    alice: { color: '#f4c94c', label: 'Public yellow', ingredients: 'Starts with one portion of yellow.' },
    bob: { color: '#f4c94c', label: 'Public yellow', ingredients: 'Starts with one portion of yellow.' },
    public: 'The starting yellow is public. Eve knows it too.',
    result: 'Start with something public. Alice, Bob and Eve all know the yellow.'
  },
  {
    alice: { color: '#e6936e', label: 'Yellow + private pink', ingredients: 'Alice adds her pink. She keeps that original pink private.' },
    bob: { color: '#9ea28f', label: 'Yellow + private blue', ingredients: 'Bob adds his blue. He keeps that original blue private.' },
    public: 'Only yellow is public so far. The private colors stay with their owners.',
    result: 'Each now has a different mixture: a public starting color combined with a private contribution.'
  },
  {
    alice: { color: '#9ea28f', label: 'Receives Bob’s mixture', ingredients: 'Alice receives yellow + blue. Her own pink stays private.' },
    bob: { color: '#e6936e', label: 'Receives Alice’s mixture', ingredients: 'Bob receives yellow + pink. His own blue stays private.' },
    public: 'Eve sees yellow and both exchanged mixtures. Neither private color travels alone.',
    result: 'Exchange the mixtures, not the private ingredients. Alice and Bob each receive the other person’s public contribution.'
  },
  {
    alice: { color: '#b18b8f', label: 'Same final mixture s', ingredients: 'Bob’s (yellow + blue) + Alice’s pink.' },
    bob: { color: '#b18b8f', label: 'Same final mixture s', ingredients: 'Alice’s (yellow + pink) + Bob’s blue.' },
    public: 'No final mixture is sent. Eve still has only yellow and the two earlier mixtures.',
    result: 'Both finish with yellow + pink + blue. The order differed, but the ingredients and amounts match: the same secret s on both sides.'
  }
];
