/**
 * What the storage keys the library and the demo own start with: `acme-theme`,
 * `acme-content-width`, `acme-brand-theme`, `acme-conversation-map-style`.
 *
 * A fork changes it here, and a person's saved choices under the old prefix
 * are not carried over. `brand/head.html` has to spell the same keys out,
 * because it runs before any module can load;
 * `tests/head-script-keys.test.ts` fails when the two disagree.
 */
export const STORAGE_PREFIX = 'acme'
