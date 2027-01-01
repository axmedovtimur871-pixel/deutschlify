// Runs the REAL tg-auth core against an in-memory fake of the Supabase admin client. Dummy token, no network.
// Run: node --test supabase/functions/tg-auth/
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { linkUser, resolveUser, telegramEmail, unlinkUser, verifyInitData } from "./core.mjs";

const TOKEN = "123456:DUMMY-not-a-real-token";
const DOMAIN = "telegram.example";
const TG = { id: 777, first_name: "Aziza", last_name: "K" };

function sign(fields, token = TOKEN) {
  const dcs = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const p = new URLSearchParams(fields);
  p.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

function fake(users = []) {
  let n = 0;
  const profiles = users.map((u) => ({ id: u.id, telegram_id: u.pTg ?? null, full_name: u.full_name ?? "" }));
  const byId = (id) => users.find((u) => u.id === id);
  const from = () => {
    const f = []; let patch = null;
    const q = {
      select: () => q, update: (p) => { patch = p; return q; },
      eq: (c, v) => { f.push((r) => r[c] === v); return q; },
      neq: (c, v) => { f.push((r) => r[c] !== v); return q; },
      maybeSingle: async () => ({ data: profiles.find((r) => f.every((g) => g(r))) ?? null, error: null }),
      then: (ok) => {
        for (const r of profiles.filter((r) => f.every((g) => g(r)))) {
          if (patch.telegram_id && profiles.some((o) => o !== r && o.telegram_id === patch.telegram_id)) return ok({ error: "unique" });
          Object.assign(r, patch);
        }
        return ok({ error: null });
      },
    };
    return q;
  };
  return {
    users, profiles, from,
    auth: {
      getUser: async (t) => { const u = users.find((x) => x.token === t); return u ? { data: { user: u } } : { data: {}, error: "bad" }; },
      admin: {
        getUserById: async (id) => ({ data: { user: byId(id) } }),
        createUser: async (a) => {
          if (users.some((u) => u.email === a.email)) return { data: {}, error: "exists" };
          const u = { id: "new" + ++n, ...a }; users.push(u);
          profiles.push({ id: u.id, telegram_id: null, full_name: a.user_metadata.full_name });
          return { data: { user: u } };
        },
        updateUserById: async (id, p) => { const u = byId(id); u.app_metadata = { ...u.app_metadata, ...p.app_metadata }; return { data: { user: u } }; },
        generateLink: async ({ email }) => ({ data: { user: users.find((u) => u.email === email) } }),
      },
    },
  };
}
const mail = () => telegramEmail(TG.id, TOKEN, DOMAIN);

test("initData: valid accepted; tampered, wrong token, stale, future and unsigned rejected", async () => {
  const now = Math.floor(Date.now() / 1000);
  const good = sign({ auth_date: String(now), user: JSON.stringify(TG), signature: "x" });
  assert.equal((await verifyInitData(good, TOKEN, 86400)).ok, true);
  assert.equal((await verifyInitData(good.replace("777", "778"), TOKEN, 86400)).reason, "bad_signature");
  assert.equal((await verifyInitData(sign({ auth_date: String(now) }, "1:other"), TOKEN, 86400)).reason, "bad_signature");
  assert.equal((await verifyInitData(sign({ auth_date: String(now - 90000) }), TOKEN, 86400)).reason, "expired");
  assert.equal((await verifyInitData(sign({ auth_date: String(now + 9000) }), TOKEN, 86400)).reason, "expired");
  assert.equal((await verifyInitData("user=x", TOKEN, 86400)).reason, "no_hash");
});

test("first sign-in creates one account; later sign-ins reuse it and keep an edited name", async () => {
  const a = fake();
  const r1 = await resolveUser(a, TG, await mail());
  assert.equal(a.profiles[0].telegram_id, 777);
  a.profiles[0].full_name = "Edited";
  const r2 = await resolveUser(a, TG, await mail());
  assert.equal(r2.user.id, r1.user.id);
  assert.equal(a.users.length, 1);
  assert.equal(a.profiles[0].full_name, "Edited");
});

test("a forged profiles.telegram_id never captures the Telegram user", async () => {
  const a = fake([{ id: "evil", email: "evil@x", app_metadata: {}, pTg: 777 }]);
  const r = await resolveUser(a, TG, await mail());
  assert.notEqual(r.user.id, "evil");
  assert.equal(a.profiles.find((p) => p.id === "evil").telegram_id, null);
});

test("link: the website account is used from then on; unlink returns to the Telegram account", async () => {
  const a = fake([{ id: "web", email: "web@x", app_metadata: { role: "r" }, token: "T" }]);
  const first = await resolveUser(a, TG, await mail());
  assert.equal((await linkUser(a, 777, "T", DOMAIN)).user.id, "web");
  assert.equal(a.users[0].app_metadata.role, "r");
  const again = await resolveUser(a, TG, await mail());
  assert.equal(again.user.email, "web@x");
  assert.deepEqual(await unlinkUser(a, 777, DOMAIN), {});
  assert.equal((await resolveUser(a, TG, await mail())).user.id, first.user.id);
});

test("link refusals: bad token, account of another Telegram user, second website account", async () => {
  const a = fake([
    { id: "w1", email: "w1@x", app_metadata: { telegram_id: 777 }, pTg: 777, token: "T1" },
    { id: "w2", email: "w2@x", app_metadata: {}, token: "T2" },
    { id: "w3", email: "w3@x", app_metadata: { telegram_id: 5 }, pTg: 5, token: "T3" },
  ]);
  assert.equal((await linkUser(a, 777, "nope", DOMAIN)).error, "bad_link_token");
  assert.equal((await linkUser(a, 777, "T3", DOMAIN)).error, "linked_to_other_telegram");
  assert.equal((await linkUser(a, 777, "T2", DOMAIN)).error, "unlink_first");
});
