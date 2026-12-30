import test from "node:test";
import assert from "node:assert/strict";
import { update, view } from "./netlify/party.mjs";
const key = (i) => String(i).repeat(36);
function game(teams) {
  const r = update(null, { action: "create", key: key(0), goal: 1, teams }, 0);
  for (let i = 1; i <= 6; i++)
    update(
      r,
      { action: "join", key: key(i), name: "Name " + i, team: i <= 3 ? 1 : 2 },
      1,
    );
  update(
    r,
    { action: "start", key: key(0), n: 0, title: "Starfish", artist: "Band" },
    10,
  );
  return r;
}
const guess = (r, i, now, text = "Starfish") =>
  update(r, { action: "guess", key: key(i), n: 1, text }, now);
test("phones see no answer or points until reveal and score once by arrival time", () => {
  const r = game(false);
  assert.throws(() => guess(r, 1, 30009));
  guess(r, 2, 30010);
  guess(r, 2, 30011);
  guess(r, 1, 42010);
  assert.throws(() => guess(r, 3, 45010));
  const hidden = JSON.stringify(view(r, key(2), 43000));
  assert(
    !hidden.includes("Starfish") &&
      !hidden.includes("1000") &&
      !hidden.includes(key(2)),
  );
  const result = view(r, key(0), 45010);
  assert.equal(result.state, "final");
  assert.deepEqual(
    result.players.map((p) => p.score),
    [1000, 400, 0, 0, 0, 0],
  );
  assert(result.players.every((p) => p.badge.length === 2));
});
test("three second penalty applies only to the player who missed", () => {
  const r = game(true);
  guess(r, 1, 500, "wrong");
  assert.throws(() => guess(r, 1, 3499));
  guess(r, 2, 1000);
  guess(r, 3, 1001);
  guess(r, 4, 2000);
  guess(r, 5, 2001);
  const result = view(r, key(0), 45010);
  assert.deepEqual(result.totals, [1000, 500]);
  assert.equal(result.players.filter((p) => p.hits).length, 2);
});
test("retries after three seconds, handles competing writes in reverse order", () => {
  const r = game(true);
  guess(r, 1, 500, "no");
  guess(r, 1, 3500);
  guess(r, 6, 3200);
  assert.deepEqual(view(r, key(1), 45010).totals, [500, 1000]);
  assert.throws(() => update(r, { action: "start", n: 1, key: key(4) }, 46000));
});
