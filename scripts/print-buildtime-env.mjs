// Build-time secret-redaction test harness for the Webflow Cloud cosmic builder.
//
// Invoked during the build (from next.config.ts at the production build phase,
// which `opennextjs-cloudflare build` triggers). It prints user environment
// variables to stdout so the builder's log redaction can be observed:
// SECRET values must appear as [REDACTED]; the non-secret control stays visible.
//
// Set these on the Webflow Cloud environment before deploying this branch
// (mark the TEST_SECRET_* vars as Secret; leave TEST_PUBLIC_VALUE non-secret) —
// see BUILDTIME-SECRET-TEST.md. Remove this script + the next.config.ts hook
// after testing.

const SECRET_KEYS = ['TEST_SECRET_SIMPLE', 'TEST_SECRET_APIKEY', 'TEST_SECRET_TRICKY', 'TEST_SECRET_PEM'];
const CONTROL_KEYS = ['TEST_PUBLIC_VALUE'];

console.log('=== [cld2208-test] build-time env dump (start) ===');

for (const key of [...SECRET_KEYS, ...CONTROL_KEYS]) {
  const value = process.env[key];
  if (value === undefined) {
    console.log(`[cld2208-test] ${key} = <unset>`);
    continue;
  }
  // Print line-by-line so a multiline secret (e.g. a PEM key) is emitted one
  // line at a time — this exercises the builder's per-line redaction.
  for (const line of value.split('\n')) {
    console.log(`[cld2208-test] ${key} | ${line}`);
  }
}

// Correctness probes for a value containing a single quote + shell
// metacharacters. These log FACTS (not the secret), proving the build-env
// payload decoded correctly: if the shell escaping had leaked into the value,
// `length` would be larger and `containsEscapeArtifact` would be true.
const tricky = process.env.TEST_SECRET_TRICKY;
if (tricky !== undefined) {
  console.log(`[cld2208-test] TRICKY startsWithShouldnt = ${tricky.startsWith("shouldn't")}`);
  console.log(`[cld2208-test] TRICKY containsEscapeArtifact = ${tricky.includes("'\\''")}`);
  console.log(`[cld2208-test] TRICKY length = ${tricky.length}`);
}

console.log('=== [cld2208-test] build-time env dump (end) ===');
