import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const site = "https://www.peoplesgreen.org";
const defaults = JSON.parse(readFileSync("src/lib/supabaseBrowser.public.json", "utf8"));
const { outputText } = ts.transpileModule(readFileSync("src/lib/supabaseClient.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
});

// Exercise the actual client initializer without making an auth or SMS request.
function init(origin?: string, url?: string, key?: string) {
  const exports = {} as { isSupabaseConfigured(): boolean };
  const client = { url: "", key: "" };
  runInNewContext(outputText, {
    exports,
    window: origin ? { location: { origin } } : undefined,
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key } },
    require(name: string) {
      if (name === "./supabaseBrowser.public.json") return defaults;
      if (name === "@supabase/supabase-js") return {
        createClient(url: string, key: string) { Object.assign(client, { url, key }); return {}; },
      };
      if (name === "./portalAuth" || name === "./authDevMode") return {};
      throw new Error("Unexpected client dependency");
    },
  });
  return { ...client, configured: exports.isSupabaseConfigured() };
}

test("production OTP uses only the matching PGP public anon pair on either site origin", () => {
  const claims = JSON.parse(Buffer.from(defaults.anonKey.split(".")[1], "base64url").toString());
  assert.equal(claims.role, "anon");
  assert.equal(claims.ref, "jgtseacyfwgbpltvlxno");
  assert.equal(defaults.url, `https://${claims.ref}.supabase.co`);
  for (const origin of [site, "https://peoplesgreen.org"]) {
    const client = init(origin);
    assert.ok(client.configured && client.url === defaults.url && client.key === defaults.anonKey);
  }
});

test("no production fallback during prerender, on localhost, previews or lookalike origins", () => {
  for (const origin of [undefined, "http://localhost:3000", "https://preview.vercel.app",
    "http://www.peoplesgreen.org", site + ".example.org"]) {
    const client = init(origin);
    assert.ok(!client.configured && client.url !== defaults.url && client.key !== defaults.anonKey);
  }
});

test("configured pair wins and partial settings never mix with the site defaults", () => {
  const url = "https://other.supabase.co";
  const client = init(site, url, "example");
  assert.ok(client.configured && client.url === url && client.key === "example");
  for (const partial of [init(site, url), init(site, undefined, "example")]) {
    assert.ok(!partial.configured && partial.url !== defaults.url && partial.key !== defaults.anonKey);
  }
});
