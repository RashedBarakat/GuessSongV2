import rules from "../party-rules.js";
import catalog from "../catalog.js";
const untimed = (r) => r.mode === "lyrics" || r.mode === "double";
function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
const validText = (s, len) =>
  typeof s === "string" && s.trim() && s.length <= len;
export function phase(r, now) {
  if (r.finished) return "final";
  if (!r.n) return "lobby";
  const hits = r.players.filter((p) => p.round === r.n).length;
  const over = r.board
    ? hits > 0 || r.misses === 2
    : hits === (r.teams ? 2 : r.players.length);
  if (!r.closed && !over && now < r.end)
    return now < r.open ? "listen" : "guess";
  return r.n === r.goal ? "final" : "reveal";
}
function totals(r) {
  return [1, 2].map(
    (t) =>
      r.players.reduce((a, p) => a + (p.team === t ? p.points : 0), 0) -
      (r.penalties?.[t - 1] || 0),
  );
}
// Settle an expired wager exactly once when the next snapshot is written.
// Read-only views derive the loss even if the host has not advanced yet.
function loss(r, now) {
  return r.board &&
    r.wager != null &&
    (r.misses || r.closed || now >= r.end) &&
    !r.players.some((p) => p.team === r.owner && p.round === r.n)
    ? r.wager
    : 0;
}
function awards(players, n) {
  const used = new Set();
  return players.map((p, i) => {
    const choices = [
      [!p.attempts, "🛋️ Couch Furniture", "Thanks for keeping the sofa warm."],
      [
        p.attempts && !p.hits,
        "🫠 Wrong Playlist",
        "Somehow at a different party.",
      ],
      [p.hits === n, "🔥 Music Addict", "Your brain has a shuffle button."],
      [
        p.time > 10000 * p.hits,
        "🐌 Slowpoke",
        "Was the answer coming by mail?",
      ],
      [
        p.hits && p.best < 2000,
        "⚡ Human Shazam",
        "Suspiciously fast. We’re watching you.",
      ],
      [!i && p.hits, "👑 Aux Royalty", "You control the car stereo now."],
      [p.hits === 1, "🎯 One-Hit Wonder", "Already planning the reunion tour."],
      [
        p.hits * 2 >= n,
        "🎧 Playlist Prophet",
        "Knows every chorus at karaoke.",
      ],
      [
        p.attempts > p.hits + 3,
        "🎲 Serial Guesser",
        "Every song is a multiple choice question with infinite options.",
      ],
      [p.hits && p.hits === p.attempts, "🏹 Sniper", "Never wasted a shot."],
      [p.hits > 1, "💿 Record Collector", "Stacking hits like vinyl."],
      [!p.hits, "🪩 Vibes Only", "Great energy. Questionable accuracy."],
      [
        p.hits > 0,
        "🧠 Deep Cut Detective",
        "That title was in there somewhere.",
      ],
      [true, "🎤 Karaoke Menace", "The neighbors have a group chat about you."],
      [true, "🥁 Air Drummer", "Please leave the coffee table alone."],
      [true, "🪩 Disco Diplomat", "Keeping the peace on the dance floor."],
      [true, "🎵 Hum Machine", "Lyrics sold separately."],
      [true, "🍿 Snack Captain", "Probably here for the chips."],
      [true, "🎸 Air Guitar Hero", "Zero strings attached."],
      [
        true,
        "🎛️ Bass Inspector",
        "Checking the speakers for structural damage.",
      ],
      [true, "📻 Radio Rebel", "Refuses to change stations."],
      [true, "🕺 Backup Dancer", "The choreography was a choice."],
      [true, "📀 Mixtape Mystic", "Still waiting for side B."],
      [true, "🥷 Silent Disco Ninja", "Practiced in front of the mirror."],
      [true, "🫡 Tour Manager", "Someone has to keep this circus moving."],
      [true, "💅 Green Room Diva", "Where is your dressing room?"],
      [true, "🎟️ Front Row Fan", "Paid for the whole seat. Used the edge."],
      [true, "🎺 Brass Section", "Subtlety is overrated."],
      [true, "🔊 Volume Criminal", "The walls are filing a complaint."],
      [true, "🎼 Encore Enthusiast", "Already asking for another round."],
      [true, "🌟 Festival Regular", "Has the wristbands to prove it."],
      [true, "🪄 Stage Magician", "Made the evening disappear."],
    ];
    const [, title, comment] = choices.find(
      ([ok, title]) => ok && !used.has(title),
    );
    used.add(title);
    return [title, comment];
  });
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
      mode:
        !b.board &&
        typeof b.mode === "string" &&
        Object.hasOwn(rules.modes, b.mode)
          ? b.mode
          : "title",
      teams: b.teams === true,
      board: b.teams === true && b.board === true,
      penalties: [0, 0],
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
    check(p && b.n === r.n, "Wrong round");
    if (
      p.round === r.n ||
      (r.teams && r.players.some((x) => x.team === p.team && x.round === r.n))
    )
      return null;
    check(state === "guess" || state === "listen", "Answer window closed");
    if (r.board) check(p.team === r.turn, "Wait for your team's turn");
    check(!p.retry || now >= p.retry, "Wait three seconds");
    check(accepted !== undefined || validText(b.text, 180), "Enter your guess");
    const hit =
      accepted === undefined
        ? rules.match(
            b.text,
            r.answers || [[r.title]],
            r.arabic,
            catalog.isMatch,
          )
        : Number(accepted);
    // Persist only the matching slot. Replaying events never needs a raw guess.
    const owner = r.teams ? p.team : p.key;
    if (r.mode === "double" && hit && r.first[owner] === hit) return null;
    p.hit = hit;
    p.attempts++;
    if (hit) {
      if (r.mode === "double" && !r.first[owner]) {
        r.first[owner] = hit;
        return r;
      }
      const ms = Math.max(0, now - r.open + r.duration);
      const longRoundPoints = Math.max(2, Math.round(1000 / (1 + ms / 120000)));
      p.round = r.n;
      p.retry = 0;
      if (r.board) p.last = r.misses ? r.value : (r.wager ?? r.value);
      else if (r.teams) {
        // Arrival order sets the team multiplier, elapsed time sets the base.
        p.at = now;
        p.base = untimed(r) ? longRoundPoints : 1000 - Math.floor(ms / 100);
        const other = r.players.find((x) => x !== p && x.round === r.n);
        p.last = p.base;
        if (other) {
          if (other.at <= now) p.last = Math.floor(p.base / 2);
          else {
            const half = Math.floor(other.base / 2);
            other.points += half - other.last;
            other.last = half;
          }
        }
      } else p.last = untimed(r) ? longRoundPoints : 1000 - Math.floor(ms / 50);
      p.points += p.last;
      p.time += ms;
      p.best = Math.min(p.best ?? Infinity, ms);
      p.hits++;
    } else if (r.board) {
      r.misses++;
      r.turn = 3 - r.owner;
      if (r.misses === 1) r.end = Math.max(r.end, now + 15000);
    } else p.retry = now + 3000;
  } else if (action === "closeClue") {
    check(
      key === r.host &&
        untimed(r) &&
        b.n === r.n &&
        r.n > 0 &&
        ["listen", "guess"].includes(state),
      "Only the host can end an active clue",
    );
    r.closed = true;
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
      if (r.board) {
        if (r.n) r.penalties[r.owner - 1] += loss(r, now);
        r.owner = r.turn = (r.n % 2) + 1;
        r.misses = 0;
        r.wager = b.wager ?? null;
        if (r.wager != null)
          check(
            Number.isSafeInteger(r.wager) &&
              r.wager >= 0 &&
              r.wager <= totals(r)[r.owner - 1],
            "Invalid wager",
          );
      }
      const groups = b.answers ?? [[b.title]];
      check(
        Array.isArray(groups) &&
          groups.length === (r.mode === "double" ? 2 : 1) &&
          groups.every(
            (group) =>
              Array.isArray(group) &&
              group.length &&
              group.length <= 24 &&
              group.every((a) => validText(a, 180)),
          ),
        "Invalid answer list",
      );
      r.answers = groups;
      r.first = {};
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
      r.closed = false;
      r.words =
        r.mode === "lyrics" && Number.isInteger(b.words)
          ? Math.max(1, b.words)
          : 0;
      r.end = untimed(r) ? r.expires : r.open + 15000;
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
  const scores = totals(r);
  const lost = loss(r, now);
  if (lost) scores[r.owner - 1] -= lost;
  const badges = state === "final" ? awards(players, r.n) : [];
  return {
    state,
    now,
    mode: r.mode || "title",
    partial: !!(
      me &&
      r.mode === "double" &&
      r.first?.[r.teams ? me.team : me.key]
    ),
    correct: !!me && me.round === r.n,
    board: r.board,
    turn: r.turn,
    owner: r.owner,
    wager: r.wager,
    steal: !!r.misses,
    lost,
    teams: r.teams,
    team: me?.team,
    retry: me?.retry,
    duration: r.duration,
    ...(r.teams ? { totals: scores, solved: solved.map((p) => p.team) } : {}),
    n: r.n,
    goal: r.goal,
    words: r.words,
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
        ? { score: p.points, hits: p.hits, badge: badges[i] }
        : {}),
    })),
  };
}
