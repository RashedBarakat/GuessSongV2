import catalog from "../catalog.js";
function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
const validText = (s, len) =>
  typeof s === "string" && s.trim() && s.length <= len;
export function phase(r, now) {
  if (r.finished) return "final";
  if (!r.n) return "lobby";
  if (now < r.open) return "listen";
  if (now < r.end) return "guess";
  return r.n === r.goal ? "final" : "reveal";
}
function badge(p, n, i) {
  if (!p.attempts)
    return ["🛋️ Couch Furniture", "Thanks for keeping the sofa warm."];
  if (!p.hits) return ["🫠 Wrong Playlist", "Somehow at a different party."];
  if (p.hits === n)
    return ["🔥 Music Addict", "Your brain has a shuffle button."];
  if (p.time / p.hits > 10000)
    return ["🐌 Slowpoke", "Was the answer coming by mail?"];
  if (p.best < 2000)
    return ["⚡ Human Shazam", "Suspiciously fast. We’re watching you."];
  if (!i) return ["👑 Aux Royalty", "You control the car stereo now."];
  if (p.hits === 1)
    return ["🎯 One-Hit Wonder", "Already planning the reunion tour."];
  if (p.hits * 2 >= n)
    return ["🎧 Playlist Prophet", "Knows every chorus at karaoke."];
  return ["🪩 Vibes Only", "Great energy. Questionable accuracy."];
}
export function update(r, b, now, accepted) {
  const { action, key } = b;
  check(/^[a-f0-9-]{36}$/.test(key), "Invalid session");
  if (action === "create") {
    check(!r, "Room already exists");
    check(
      Number.isInteger(b.goal) && b.goal >= 0 && b.goal <= 100,
      "Choose up to 100 rounds",
    );
    return {
      host: key,
      teams: b.teams === true,
      goal: b.goal,
      n: 0,
      players: [],
      expires: now + 21600000,
    };
  }
  check(r && now < r.expires, "Room expired or unavailable");
  const state = phase(r, now),
    p = r.players.find((x) => x.key === key);
  if (action === "info") return null;
  if (action === "join") {
    if (p) return null;
    check(
      state === "lobby" && r.players.length < 20,
      "Game started or room full",
    );
    check(validText(b.name, 22), "Enter a shorter name");
    const name = b.name.trim();
    check(
      !r.players.some((x) => x.name.toLowerCase() === name.toLowerCase()),
      "Name already taken",
    );
    if (r.teams) check([1, 2].includes(b.team), "Select a team");
    r.players.push({
      key,
      team: r.teams ? b.team : 0,
      name,
      hits: 0,
      points: 0,
      time: 0,
      best: Infinity,
      attempts: 0,
    });
  } else if (action === "guess") {
    check(
      p &&
        b.n === r.n &&
        (state === "guess" || (r.teams && state === "listen")),
      "Answer window closed",
    );
    if (p.round === r.n) return null;
    if (r.teams) {
      if (r.players.some((x) => x.team === p.team && x.round === r.n))
        return null;
      check(!p.retry || now >= p.retry, "Wait three seconds");
    }
    check(accepted !== undefined || validText(b.text, 180), "Enter your guess");
    const ms = now - r.open + (r.teams ? r.duration : 0);
    p.attempts++;
    if (!r.teams) p.round = r.n;
    p.last = 0;
    if (accepted ?? catalog.isMatch(b.text, [r.title], r.arabic)) {
      p.round = r.n;
      p.last = r.teams ? r.value : 1000 - Math.floor(ms / 20);
      if (r.teams) {
        // A concurrent earlier submission may commit second. Order by arrival.
        p.at = now;
        const other = r.players.find((x) => x !== p && x.round === r.n);
        if (other) {
          if (other.at <= now) p.last = r.value / 2;
          else {
            other.last = r.value / 2;
            other.points -= r.value / 2;
          }
        }
      }
      p.points += p.last;
      p.time += ms;
      p.best = Math.min(p.best ?? Infinity, ms);
      p.hits++;
    } else if (r.teams) p.retry = now + 3000;
  } else if (action === "start" || action === "finish") {
    check(key === r.host, "Host only");
    check(
      b.n === r.n && ["lobby", "reveal"].includes(state) && r.players.length,
      "Round unavailable",
    );
    if (action === "finish") {
      check(r.n > 0, "Play a round first");
      r.finished = true;
    } else {
      check(
        validText(b.title, 180) && validText(b.artist, 180),
        "Missing track info",
      );
      r.n++;
      r.title = b.title;
      r.artist = b.artist;
      r.arabic = !!b.arabic;
      if (r.teams)
        check(
          [1, 2].every((t) => r.players.some((p) => p.team === t)),
          "Both teams need a player",
        );
      r.value = [100, 200, 300, 400, 500].includes(b.value) ? b.value : 1000;
      r.duration =
        r.teams && [2, 5, 10, 20, 30].includes(b.seconds)
          ? b.seconds * 1000
          : 30000;
      for (const player of r.players) player.retry = 0;
      r.open = now + r.duration;
      r.end = r.open + 15000;
    }
  } else {
    check(action === "poll" && (key === r.host || p), "Join this room first");
    return null;
  }
  return r;
}
export function view(r, key, now) {
  const state = phase(r, now),
    reveal = ["reveal", "final"].includes(state);
  const me = r.players.find((x) => x.key === key);
  const players = [...r.players];
  if (state === "final")
    players.sort(
      (a, b) => b.points - a.points || b.hits - a.hits || a.time - b.time,
    );
  const solved = players.filter((p) => p.round === r.n);
  const totals = [1, 2].map((t) =>
    players.reduce((a, p) => a + (p.team === t ? p.points : 0), 0),
  );
  return {
    state,
    now,
    teams: r.teams,
    team: me?.team,
    retry: me?.retry,
    duration: r.duration,
    ...(r.teams ? { totals, solved: solved.map((p) => p.team) } : {}),
    n: r.n,
    goal: r.goal,
    open: r.open,
    end: r.end,
    me: me?.name,
    locked:
      !!me &&
      (me.round === r.n || (r.teams && solved.some((p) => p.team === me.team))),
    ...(reveal ? { title: r.title, artist: r.artist } : {}),
    players: players.map((p, i) => ({
      team: p.team,
      name: p.name,
      ...(reveal ? { gain: p.round === r.n ? p.last : 0 } : {}),
      ...(state === "final"
        ? { score: p.points, hits: p.hits, badge: badge(p, r.n, i) }
        : {}),
    })),
  };
}
