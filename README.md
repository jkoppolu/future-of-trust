# The Future of Trust

An accessible, interactive single-page introduction to post-quantum cryptography, from first principles.

**Website:** https://jkoppolu.github.io/future-of-trust/

Vanilla HTML, CSS, JavaScript and SVG. No runtime dependencies, build step, analytics, external fonts or data collection. Everything in the demonstrations runs locally in the visitor’s browser.

## Preview

From this directory:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Visit http://127.0.0.1:8080. Use an HTTP server because the JavaScript uses modules.

## Test

Node.js 20 or later:

```sh
node --test tests/*.test.mjs
node --check app.js
python3 tests/structure.py
```

The tests check every Diffie–Hellman slider combination, known arithmetic, timeline boundaries, certificate cases, all 108 migration policy/capability/attacker combinations, and successful/failed decryption with matching/different AES-GCM keys.

The story starts with a shared secret s, uses an explicitly hypothetical color-mixing analogy, and only then introduces Diffie–Hellman arithmetic. The encryption example generates fresh throwaway keys in the browser; it collects and sends no data.

The later chapters continue Alice, Bob and Eve’s story: trust anchors explain where certificate validation stops; the TLS explorer tracks shared-secret, identity and observer knowledge; a three-step capsule exchange introduces KEMs before ML-KEM; and four guided migration scenarios separate compatibility, recorded-traffic recovery and impersonation. The capsule and noisy-equation illustrations are conceptual, not cryptographic implementations.

## Publish

GitHub repository Settings → Pages → Deploy from a branch → `master` → `/ (root)`. `.nojekyll` keeps this a plain static site. GitHub Pages handles HTTPS. There is no build artifact to generate.

## Content and model boundaries

Primary sources and review date are visible on the page. Review snapshot: 10 December 2026. TLS sources include original RFC 8446 and its 2026 replacement RFC 9846; hybrid sources include RFC 9954 and RFC 10024. NIST FIPS 203 and 204 define ML-KEM and ML-DSA respectively. The December 2 NSA and joint ONCD/NSA/CISA statements are distinguished from speculative conclusions about undisclosed attacks.

The bounded earlier-chat read did not expose the original pasted NSA URL; the matching December 2 announcement and companion statement were located and verified directly on nsa.gov.

The site is educational, not a cryptographic implementation or advice for a particular organization's infrastructure. The small-number Diffie–Hellman demonstration is intentionally breakable. The migration simulator assumes TLS 1.3, correct implementations, secure symmetric encryption/key derivation, uncompromised endpoints, and an unbroken ML-DSA authentication path when selected. It models passive recovery separately from active impersonation. The future attack timeline is hypothetical.

## Manual review checklist

- Desktop and narrow mobile layouts; keyboard-only navigation and visible focus.
- All controls and live result announcements; no horizontal page overflow.
- Reduced-motion preference; content readable without JavaScript.
- TLS previous/next boundaries and direct step selection.
- Compatibility fallback versus strict refusal; independent signature/key-agreement outcomes.
- All internal anchor targets and relative asset paths.

When revising factual claims, check current primary sources and update the review date only after a fresh review. Avoid introducing private organizational information.
