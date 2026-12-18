import { createClient } from "@supabase/supabase-js";

const PROJECT_REF = "mvdczyitbkxkldjughor";
const CONFIRMATION = "DELETE-ALL-LEGACY-AUTH-USERS-mvdczyitbkxkldjughor";
const EXPECTED_USERS = 12;
const PER_PAGE = 100;

function requireEnv(name) {
  const value = process.env[name];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("Required protected environment variable is missing: " + name);
  }
  return value;
}

function safeFailure(stage, index = null) {
  const suffix = index === null ? "" : " at user position " + index;
  throw new Error("Supabase Auth zero-start failed during " + stage + suffix +
    ". No email addresses, user IDs, tokens or response bodies were logged.");
}

async function listAllUsers(client) {
  const users = [];
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: PER_PAGE,
    });
    if (error || !data || !Array.isArray(data.users)) safeFailure("user inventory");
    users.push(...data.users);
    if (data.users.length < PER_PAGE) return users;
  }
  throw new Error("Supabase Auth zero-start stopped because pagination exceeded 100 pages.");
}

async function main() {
  const url = requireEnv("SUPABASE_URL");
  const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const confirmation = requireEnv("AUTH_ADMIN_ZERO_START_CONFIRMATION");

  if (confirmation !== CONFIRMATION) {
    throw new Error("Exact zero-start confirmation phrase is missing or incorrect.");
  }

  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== PROJECT_REF + ".supabase.co" ||
      parsed.pathname !== "/" || parsed.search !== "" || parsed.hash !== "") {
    throw new Error("Refusing to run: SUPABASE_URL does not match the pinned Production project.");
  }

  const client = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { "X-Client-Info": "sykabelajar-stage7-auth-zero-start" },
    },
  });

  const users = await listAllUsers(client);
  if (users.length === 0) {
    console.log("PASS: Supabase Auth already has zero users; no deletion was required.");
    return;
  }
  if (users.length > EXPECTED_USERS) {
    throw new Error("Refusing to delete: the latest read-only audit found at most " + EXPECTED_USERS +
      " legacy Auth users; current count is " + users.length + ". Reconcile the count before proceeding.");
  }

  for (let index = 0; index < users.length; index += 1) {
    const user = users[index];
    if (!user || typeof user.id !== "string" || user.id.length < 30) {
      safeFailure("user inventory validation", index + 1);
    }
    const { error } = await client.auth.admin.deleteUser(user.id);
    if (error) safeFailure("Auth Admin API deletion", index + 1);
  }

  const remaining = await listAllUsers(client);
  if (remaining.length !== 0) {
    throw new Error("Supabase Auth postflight failed: " + remaining.length +
      " account(s) remain. No user identifiers or personal data were logged.");
  }

  console.log("PASS: deleted all remaining legacy Supabase Auth users (maximum 12) through the supported Auth Admin API.");
  console.log("PASS: postflight Auth Admin user inventory is zero.");
  console.log("PASS: no account metadata, emails, UUIDs, credentials or tokens were exported or logged.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Supabase Auth zero-start failed.");
  process.exitCode = 1;
});
