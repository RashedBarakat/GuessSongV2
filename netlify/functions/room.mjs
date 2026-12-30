import { getStore } from "@netlify/blobs";
import { update, view } from "../party.mjs";
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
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
    Math.abs(now - Number(b.room.slice(0, 13))) > 21600000
  )
    return reply({ error: "Room unavailable" }, 400);
  const store = getStore({ name: "couch-v1", consistency: "strong" });
  for (let i = 0; i < 16; i++) {
    const old = await store.getWithMetadata(b.room, { type: "json" });
    let next;
    try {
      next = update(old?.data, b, now);
    } catch (e) {
      return reply({ error: e.message }, 400);
    }
    if (!next) return reply(view(old.data, b.key, Date.now()));
    const write = await store.setJSON(
      b.room,
      next,
      old ? { onlyIfMatch: old.etag } : { onlyIfNew: true },
    );
    if (write.modified) return reply(view(next, b.key, Date.now()));
    await new Promise((resolve) =>
      setTimeout(resolve, 20 + Math.random() * 80),
    );
  }
  return reply({ error: "Room busy. Try again." }, 409);
};
export const config = {
  rateLimit: { windowSize: 60, windowLimit: 1500, aggregateBy: ["ip"] },
};
