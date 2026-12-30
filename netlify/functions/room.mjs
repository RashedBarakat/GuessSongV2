import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { update, view } from "../party.mjs";
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// The host alone writes the snapshot. Phones append independent events so
// simultaneous joins and guesses cannot overwrite one another.
async function loadRound(store, room, r) {
  const prefix = room + "/" + r.n + "/";
  const { blobs } = await store.list({ prefix });
  for (const key of blobs.map((b) => b.key).sort()) {
    const [at, encoded] = key.slice(prefix.length).split(".");
    const event = JSON.parse(Buffer.from(encoded, "base64url").toString());
    try {
      update(
        r,
        { ...event, n: r.n, action: r.n ? "guess" : "join" },
        Number(at),
        event.accepted,
      );
    } catch {
      // A simultaneous duplicate name or guess inside a cooldown loses.
    }
  }
}
export default async (req) => {
  const now = Date.now();
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 405);
  const b = await req.json().catch(() => null);
  if (
    !b ||
    !/^\d{13}-[a-f0-9]{12}$/.test(b.room) ||
    !/^[-a-f0-9]{36}$/.test(b.key) ||
    Math.abs(now - Number(b.room.slice(0, 13))) > 21600000
  )
    return reply({ error: "Room unavailable" }, 400);
  b.key = createHash("sha256").update(b.key).digest("hex").slice(0, 36);
  const store = getStore({ name: "couch-v1", consistency: "strong" });
  const old = await store.getWithMetadata(b.room, { type: "json" });
  const current = old?.data;
  if (current && b.action !== "create") await loadRound(store, b.room, current);
  let next;
  try {
    next = update(current, b, now);
  } catch (e) {
    return reply({ error: e.message }, 400);
  }
  if (!next) return reply(view(current, b.key, Date.now()));
  if (b.action === "join" || b.action === "guess") {
    const p = next.players.find((p) => p.key === b.key);
    const event =
      b.action === "join"
        ? { key: b.key, name: p.name, team: p.team }
        : { key: b.key, accepted: p.round === next.n && p.last > 0 };
    const encoded = Buffer.from(JSON.stringify(event)).toString("base64url");
    await store.set(b.room + "/" + next.n + "/" + now + "." + encoded, "1");
  } else {
    const write = await store.setJSON(
      b.room,
      next,
      old ? { onlyIfMatch: old.etag } : { onlyIfNew: true },
    );
    if (!write.modified)
      return reply({ error: "Room updated. Try again." }, 409);
  }
  return reply(view(next, b.key, Date.now()));
};
export const config = {
  rateLimit: { windowSize: 60, windowLimit: 1500, aggregateBy: ["ip"] },
};
