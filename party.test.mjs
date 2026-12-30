import test from "node:test";
import assert from "node:assert/strict";
import { update, view } from "./netlify/party.mjs";
const key = (i) => i.toString(16).padStart(36, "0");
function game({ teams = false, board = false, goal = 1, count = 6 } = {}) {
  const r = update(
    null,
    { action: "create", key: key(0), goal, teams: teams || board, board },
    0,
  );
  for (let i = 1; i <= count; i++)
    update(
      r,
      {
        action: "join",
        key: key(i),
        name: "Player " + i,
        team: i <= count / 2 ? 1 : 2,
      },
      1,
    );
  start(r, 10);
  return r;
}
const start = (r, now, params = {}) =>
  update(
    r,
    {
      action: "start",
      key: key(0),
      n: r.n,
      title: "Starfish",
      artist: "Band",
      ...params,
    },
    now,
  );
const guess = (r, i, now, text = "Starfish") =>
  update(r, { action: "guess", key: key(i), n: r.n, text }, now);
test("FFA scores from playback through the final 15 seconds, locks once and hides answers", () => {
  const r = game();
  guess(r, 1, 1000, "no");
  assert.throws(() => guess(r, 1, 3999), /three seconds/);
  guess(r, 1, 4000, "no");
  guess(r, 1, 7000);
  guess(r, 1, 9000);
  const v = view(r, key(1), 9200);
  assert(v.locked && v.correct);
  assert(!JSON.stringify(v).includes("Starfish"));
  assert.equal(v.state, "listen");
  assert.equal(view(r, key(2), 30010).state, "guess");
  guess(r, 2, 45009);
  assert.throws(() => guess(r, 3, 45010));
  assert.deepEqual(
    view(r, key(0), 45010).players.map((p) => p.score),
    [861, 101, 0, 0, 0, 0],
  );
});
test("all players correct ends the round and every badge is distinct for 20 players", () => {
  const r = game({ count: 20, goal: 2 });
  for (let i = 1; i <= 20; i++) guess(r, i, 100 + i);
  assert.equal(view(r, key(0), 130).state, "reveal");
  start(r, 200);
  assert(!view(r, key(1), 210).locked);
  for (let i = 1; i <= 20; i++) guess(r, i, 300 + i);
  const final = view(r, key(0), 325);
  assert.equal(final.state, "final");
  assert.equal(new Set(final.players.map((p) => p.badge[0])).size, 20);
});
test("team cooldown is personal, speed and arrival order count, both teams end early", () => {
  const r = game({ teams: true });
  guess(r, 1, 500, "no");
  assert.throws(() => guess(r, 1, 3499));
  guess(r, 2, 1000);
  guess(r, 3, 1001);
  assert(view(r, key(1), 1100).locked);
  guess(r, 4, 2000);
  guess(r, 5, 2001);
  const result = view(r, key(0), 2100);
  assert.equal(result.state, "final");
  assert.deepEqual(result.totals, [991, 490]);
  assert.equal(result.players.filter((p) => p.hits).length, 2);
});
test("simultaneous writes in reverse order use arrival times", () => {
  const r = game({ teams: true });
  guess(r, 1, 500, "no");
  guess(r, 1, 3500);
  guess(r, 6, 3200);
  assert.deepEqual(view(r, key(1), 45010).totals, [483, 969]);
  assert.throws(() => update(r, { action: "start", n: 1, key: key(4) }, 46000));
});
function funded() {
  const r = game({ board: true, goal: 4 });
  guess(r, 1, 100);
  start(r, 200, { value: 100 });
  guess(r, 4, 250);
  return r;
}
test("board accepts a 700 stake from 1000, adds it on a hit and caps at balance", () => {
  assert.throws(
    () => start(funded(), 300, { value: 100, wager: 1001 }),
    /Invalid wager/,
  );
  const r = funded();
  start(r, 300, { value: 100, wager: 700 });
  assert.throws(() => guess(r, 4, 400), /turn/);
  guess(r, 1, 500);
  assert.deepEqual(view(r, key(0), 600).totals, [1700, 100]);
});
test("board miss deducts once and exposes only a face-value steal", () => {
  const r = funded();
  start(r, 300, { value: 100, wager: 700 });
  guess(r, 1, 500, "miss");
  const v = view(r, key(4), 501);
  assert.equal(v.turn, 2);
  assert(v.steal);
  assert.equal(v.title, undefined);
  assert.deepEqual(v.totals, [300, 100]);
  assert.throws(() => guess(r, 2, 510), /turn/);
  guess(r, 4, 550);
  assert.deepEqual(view(r, key(1), 600).totals, [300, 200]);
  start(r, 650);
  assert.deepEqual(view(r, key(1), 700).totals, [300, 200]);
  guess(r, 4, 800, "miss");
  guess(r, 1, 900, "miss");
  assert.equal(view(r, key(0), 901).state, "final");
});
test("a timeout loses a wager and a late miss leaves a full steal window", () => {
  const r = funded();
  start(r, 300, { value: 100, seconds: 2, wager: 700 });
  assert.deepEqual(view(r, key(0), 17300).totals, [300, 100]);
  guess(r, 1, 17200, "miss");
  assert.equal(r.end, 32200);
  guess(r, 4, 32000);
  assert.deepEqual(view(r, key(0), 33000).totals, [300, 200]);
});
test("room mode is public, answer aliases stay private and artist guesses lock", () => {
  const r = game({ teams: true, goal: 2 });
  guess(r, 1, 100);
  guess(r, 4, 200);
  r.mode = "artist";
  start(r, 300, { answers: [["Performer", "Stage Name"]] });
  const info = view(r, key(1), 350);
  assert.equal(info.mode, "artist");
  assert(!JSON.stringify(info).includes("Performer"));
  guess(r, 1, 400, "Starfish");
  assert(!view(r, key(1), 410).locked);
  guess(r, 2, 500, "Stage Name");
  assert(view(r, key(1), 520).locked);
});
test("Double Trouble shares partial credit within teams and replays only match slots", () => {
  const r = update(
    null,
    { action: "create", key: key(0), goal: 1, mode: "double", teams: true },
    0,
  );
  for (let i = 1; i <= 4; i++)
    update(
      r,
      { action: "join", key: key(i), team: i <= 2 ? 1 : 2, name: "P" + i },
      1,
    );
  start(r, 10, { answers: [["First Track"], ["Second Track"]] });
  const replay = structuredClone(r);
  for (const [i, now, text] of [
    [1, 40, "First Track"],
    [3, 60, "Second Track"],
    [2, 80, "Second Track"],
    [4, 100, "First Track"],
  ]) {
    const change = guess(r, i, now, text);
    const hit = change.players.find((p) => p.key === key(i)).hit;
    update(replay, { action: "guess", key: key(i), n: 1 }, now, hit);
    assert.deepEqual(view(r, key(0), now), view(replay, key(0), now));
    if (i === 1) {
      assert(view(r, key(2), 50).partial);
      assert(!view(r, key(3), 50).partial);
      assert.equal(guess(r, 2, 51, text), null);
      assert(!view(r, key(1), 52).locked);
    }
  }
  assert.equal(view(r, key(0), 110).state, "final");
});
