import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../../.github/workflows/auth-worker-staging-deploy.yml", import.meta.url),
  "utf8",
);
const providerGateStart = workflow.indexOf("const publicProviders = await publicProvidersResponse.json();");
const providerGateEnd = workflow.indexOf("const unauthenticatedAdminResponse", providerGateStart);
assert.ok(providerGateStart >= 0 && providerGateEnd > providerGateStart, "hosted provider discovery gate must exist");
const providerGate = workflow.slice(providerGateStart, providerGateEnd);

assert.match(
  providerGate,
  /assert\.deepEqual\(\s*\[\.\.\.publicProviders\.providers\]\.sort\(\),\s*\["github",\s*"google"\]/,
  "deployment must require both Google/Gmail and GitHub, and no other social provider",
);
assert.doesNotMatch(providerGate, /facebook|twitter/i, "deployment must not accept legacy social providers");
assert.match(
  workflow,
  /Type DEPLOY-STAGING-WORKER-sykabelajar-auth-poc to deploy only the isolated staging Worker/,
  "staging deployment must retain its explicit owner confirmation",
);
assert.match(
  workflow,
  /test "\$CONFIRMATION" = "DEPLOY-STAGING-WORKER-sykabelajar-auth-poc"/,
  "workflow must enforce the exact deployment confirmation",
);
assert.match(
  workflow,
  /name: Deploy only the isolated Better Auth staging Worker/,
  "workflow must deploy only the isolated staging Worker",
);

console.log("Better Auth staging deployment gate requires exactly Google/Gmail + GitHub and retains the explicit staging-only confirmation.");
