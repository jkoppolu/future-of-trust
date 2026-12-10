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
  ['ClientHello', 'Alice to Bob · visible on the network', 'Alice sends her supported methods and a fresh public contribution, like her first exchanged color mixture. Her private value stays with her.'],
  ['ServerHello', 'Bob to Alice · visible on the network', 'Bob selects compatible methods and supplies his public contribution. Each side now computes s locally and derives keys for protecting the remaining setup messages. Those keys alone do not tell Alice who answered.'],
  ['EncryptedExtensions', 'Bob to Alice · encrypted with handshake keys', 'Bob confirms other agreed settings inside the newly encrypted channel. Eve can no longer simply read these messages if the exchange is secure. Alice still has to check who holds the other end of that channel.'],
  ['Certificate', 'Bob to Alice · encrypted with handshake keys', 'Bob sends the signed name-to-key bindings. Alice checks the requested domain and the path to a root she already trusts. Anyone could copy this public chain, so it is not yet proof that the peer owns Bob’s key.'],
  ['CertificateVerify', 'Bob to Alice · encrypted with handshake keys', 'Bob signs a representation of the handshake so far. Alice checks it with the certificate’s public key. This ties possession of Bob’s signing key to the public contributions and choices in this conversation. She still must verify Finished.'],
  ['Server Finished', 'Bob to Alice · encrypted with handshake keys', 'Bob sends a secret-derived check of the transcript. Alice verifies it to confirm the handshake key material and the conversation record. With the certificate and signature checks also passed, she accepts the server authentication.'],
  ['Client Finished', 'Alice to Bob · encrypted with handshake keys', 'Alice sends her own secret-derived transcript check, which Bob verifies. Both sides now have the required confirmation for this teaching flow. It proves Alice’s side has the keys, not the real-world identity of the browser’s user.'],
  ['Application data', 'Both directions · encrypted with application keys', 'Alice can finally send “Meet me at 6.” TLS uses separate traffic keys for each direction and checks each protected record for tampering. Eve still sees traffic metadata; encryption does not make either endpoint honest.']
];
export const tlsKnowledge = [
  { question: 'Which methods can we both use?', secret: 'Not yet', identity: 'Not verified', observer: 'The offered methods and Alice’s public contribution.' },
  { question: 'Can we independently arrive at the same s?', secret: 'Computed locally; handshake keys derived', identity: 'Not verified', observer: 'Both public contributions and the selected methods, not s.' },
  { question: 'Which other settings did Bob agree to?', secret: 'Handshake encryption is available', identity: 'Still not verified', observer: 'Encrypted records and metadata, under the secure-exchange assumption.' },
  { question: 'Which public key is authorized for this name?', secret: 'Handshake keys available', identity: 'Name-to-key binding checked; possession still unproved', observer: 'Encrypted records, including the certificate message.' },
  { question: 'Does this peer hold that key for this conversation?', secret: 'Handshake keys available', identity: 'Signing-key possession checked; Finished still pending', observer: 'Encrypted records; the handshake signature is inside them.' },
  { question: 'Do the keys and the conversation record check out?', secret: 'Alice has verified Bob’s key confirmation', identity: 'Server accepted after all checks pass', observer: 'Encrypted records; no session secret is transmitted.' },
  { question: 'Can Alice confirm her view to Bob?', secret: 'Both required Finished checks passed', identity: 'Server authenticated; browser user not identified', observer: 'Encrypted records and metadata.' },
  { question: 'Can we now send the actual message?', secret: 'Separate application traffic keys in use', identity: 'Server authenticated in this flow', observer: 'Encrypted content, addresses, sizes and timing.' }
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

export const kemSteps = [
  { alice: 'Keeps a private decapsulation key. Sends the public encapsulation key.', bob: 'Receives Alice’s public key. No shared secret yet.', public: 'Alice’s public key, not her private key.', result: 'A public key can travel openly. It is designed not to reveal the private key.' },
  { alice: 'Still holds her private key. Receives Bob’s ciphertext c.', bob: 'Encapsulation produces s and c together. Bob keeps s and sends c.', public: 'The public key and ciphertext c. Neither private key nor s is sent.', result: 'Bob now has s. Alice has the capsule c and the private key needed to recover the same s.' },
  { alice: 'Decapsulates c with her private key and obtains s.', bob: 'Already holds the matching s from encapsulation.', public: 'Exactly the same public messages as before. No additional secret crosses the network.', result: 'Alice has s. Bob has s. That is the same outcome as before, reached through a different construction. Authentication is still a separate job.' }
];
export const migrationScenarios = {
  legacy: { client: 'legacy', policy: 'prefer', auth: 'classical', classicalBroken: true, kemBroken: false, prompt: 'Alice’s old client connects using classical methods. Predict: will Bob’s hybrid support protect this particular recorded session?' },
  hybrid: { client: 'hybrid', policy: 'prefer', auth: 'classical', classicalBroken: true, kemBroken: false, prompt: 'The key exchange uses both routes, but signatures remain classical. Compare passive decryption with active impersonation: do they have the same answer?' },
  full: { client: 'full', policy: 'require', auth: 'require', classicalBroken: true, kemBroken: false, prompt: 'Both sides support hybrid keys and a complete PQ authentication path. Now break ML-KEM as well: which protection changes, and which does not?' },
  strict: { client: 'legacy', policy: 'require', auth: 'classical', classicalBroken: true, kemBroken: false, prompt: 'Bob requires a hybrid exchange, but Alice cannot perform one. Predict: should this connect with weaker protection, or refuse?' }
};
