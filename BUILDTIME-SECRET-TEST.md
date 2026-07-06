# Build-time secret redaction test (Webflow Cloud cosmic builder)

Test fixture for **CLD-476 / CLD-2208** — verifies the cosmic builder exposes
secret env vars to the build **and** redacts their values from build logs.

## How it works

- `scripts/print-buildtime-env.mjs` dumps the env vars below to stdout.
- `next.config.ts` runs it via `npm run buildtime:secret-check` during the
  production build (`opennextjs-cloudflare build` → `next build`), so its output
  flows through the builder's log pipeline.

## 1. Set these env vars on the Webflow Cloud environment

Mark the `TEST_SECRET_*` vars as **Secret**; leave `TEST_PUBLIC_VALUE` non-secret.

| Name | Value | Secret? |
|---|---|---|
| `TEST_SECRET_SIMPLE` | `cld2208-secret-simple-DO-NOT-LEAK` | ✅ |
| `TEST_SECRET_APIKEY` | `sk_test_cld2208_DEADBEEF1234abcd5678` | ✅ |
| `TEST_SECRET_TRICKY` | `shouldn't $(echo x) "q" & leak cld2208` | ✅ |
| `TEST_SECRET_PEM` | *(multiline — below)* | ✅ |
| `TEST_PUBLIC_VALUE` | `cld2208-public-OK-to-show` | ❌ |

`TEST_SECRET_PEM` (paste as a multiline value):

```
-----BEGIN PRIVATE KEY-----
cld2208AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLL
cld2208MMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXX
cld2208YYYYZZZZ0000111122223333444455556666777788889999
-----END PRIVATE KEY-----
```

## 2. Deploy this branch + read the build logs

Look for the `[cld2208-test]` lines. Expected:

- `[cld2208-test] TEST_SECRET_* | ...` → the value shows as `[REDACTED]` (every PEM line too).
- `[cld2208-test] TEST_PUBLIC_VALUE | cld2208-public-OK-to-show` → **visible** (redaction is secret-scoped).
- `TRICKY startsWithShouldnt = true`, `TRICKY containsEscapeArtifact = false`, `TRICKY length = 38` → the parser decoded the value correctly (a larger length or `true` artifact means the shell escaping leaked in).

The raw secret values (`DO-NOT-LEAK`, `DEADBEEF1234`, PEM body, ...) must appear **nowhere** in the logs. Check all surfaces: stored dashboard logs, live tail, and CloudWatch/Datadog.

> Requires the producer (CLD-2207) deployed too, so secrets actually reach the build. **Delete the test env vars and revert this branch after testing.**
