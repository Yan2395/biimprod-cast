// Optional live integration tests require a previously minted disposable identity.
// Never log its session or run this suite against the requesting user's account.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { defaults } from "@/features/casting/producer/calculations";

function testClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  try {
    const { session } = JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`, "utf8"));
    if (!session?.access_token || !session?.user?.email?.startsWith("agent-test+")) return null;
    return { client: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${session.access_token}` } } }), userId: session.user.id as string };
  } catch { return null; }
}
const test = testClient();
const foreignId = "00000000-0000-4000-8000-000000000001";
describe.skipIf(!test)("Private producer budgets (live disposable identity)", () => {
  it("lets a signed-in owner read their saved budget", async () => {
    if (!test) throw new Error("Disposable test identity required");
    const { data, error } = await test.client.from("producer_budgets").select("user_id, snapshot").eq("user_id", test.userId).single();
    expect(error).toBeNull();
    expect(data?.user_id).toBe(test.userId);
    expect(data?.snapshot.version).toBe(1);
  });
  it("does not expose another owner's budget", async () => {
    if (!test) throw new Error("Disposable test identity required");
    const { data, error } = await test.client.from("producer_budgets").select("user_id").eq("user_id", foreignId);
    expect(error).toBeNull(); expect(data).toEqual([]);
  });
  it("rejects creating a budget for another account", async () => {
    if (!test) throw new Error("Disposable test identity required");
    const { error } = await test.client.from("producer_budgets").insert({ user_id: foreignId, snapshot: { version: 1, sourceName: "Тест", settings: defaults, plans: {}, actors: [] } });
    expect(error?.code).toBe("42501");
  });
  it("does not let a caller transfer ownership of their budget", async () => {
    if (!test) throw new Error("Disposable test identity required");
    const { error } = await test.client.from("producer_budgets").update({ user_id: foreignId }).eq("user_id", test.userId);
    expect(error?.code).toBe("42501");
  });
});