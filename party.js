const $ = (id) => document.getElementById(id),
  screen = $("screen");
const board = new URLSearchParams(location.search).has("board"),
  guest = !!location.hash;
const host =
  parent !== window && location.search.includes("embedded")
    ? parent.scoring
    : null;
const { modes } = partyRules;
const selectedMode = () => (board ? "title" : $("gameMode").value || "title");
const isVisual = (id) => ["cover", "lyrics"].includes(id);
function setupModes() {
  $("modePicker").hidden = false;
  for (const [id, [label]] of Object.entries(modes))
    $("gameMode").add(new Option(label, id));
  $("gameMode").onchange = () => {
    const id = selectedMode();
    $("rules").hidden =
      !$("race").checked || id === "double" || (!board && id === "lyrics");
    $("gameHint").textContent =
      modes[id][3] +
      (id === "instrumental" || id.startsWith("vocals")
        ? " First use downloads about 95 MB on the host device."
        : "");
  };
  $("gameMode").onchange();
}
let hostSelection;
function menuGroups() {
  const { artists, all, folders, counts } = hostSelection;
  const names = $("random").checked ? all : artists;
  const byArtist = new Map();
  for (const [lang, groups] of Object.entries(folders)) {
    for (const [genre, members] of Object.entries(groups)) {
      for (const member of members) byArtist.set(member, lang + " · " + genre);
    }
  }
  const groups = new Map();
  for (const name of names) {
    const label = byArtist.get(name) || "Other";
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(name);
  }
  const entries = names.map((a) => [a, [a]]).concat([...groups]);
  return entries.map(([label, artists]) => [
    label,
    Array(
      Math.min(
        5,
        artists.reduce((sum, a) => sum + counts[a], 0),
      ),
    ).fill({ artists }),
  ]);
}
function mixedColumns(groups, n) {
  const artist = shuffled(groups.slice(0, n)),
    genre = shuffled(groups.slice(n));
  const picks = [];
  while (picks.length < 6 && (artist.length || genre.length)) {
    if (artist.length) picks.push(artist.pop());
    if (genre.length && picks.length < 6) picks.push(genre.pop());
  }
  return picks;
}
function chooseTile(tile, turn, balance, proceed) {
  if (!tile.bonus || tile.wager != null || tile.free) return proceed();
  screen.innerHTML =
    '<div class="eyebrow">Team ' +
    (turn + 1) +
    ' · Hidden bonus</div><h1>Double or nothing</h1><form class="card" id="bet"><p>' +
    escape(tile.label) +
    " · " +
    tile.points +
    " point tile</p><strong>Balance · " +
    balance +
    " pts</strong>" +
    (balance
      ? '<label>Wager<input id="stake" type="number" inputmode="numeric" required min="0" max="' +
        balance +
        '" step="1" value="' +
        Math.min(tile.points, balance) +
        '"></label><div id="preview"></div><p>Miss and the other team can steal ' +
        tile.points +
        " points.</p><button>Confirm wager</button>"
      : "<p>No points to risk yet. Play for " +
        tile.points +
        " points without a penalty.</p><button>Play tile</button>") +
    "</form>";
  if (balance) {
    const preview = () => {
      const value = $("stake").valueAsNumber;
      $("preview").textContent = $("stake").validity.valid
        ? "Win → " + (balance + value) + " · Miss → " + (balance - value)
        : "Enter a whole number from 0 to " + balance;
    };
    $("stake").oninput = preview;
    preview();
  }
  $("bet").onsubmit = (e) => {
    e.preventDefault();
    if (balance) tile.wager = $("stake").valueAsNumber;
    else tile.free = true;
    proceed();
  };
}
function refreshMenu() {
  hostSelection = host.catalog();
  const n = hostSelection.artists.length;
  $("count").textContent = n + " artists selected in the main game.";
  $("create").disabled = !(n || (board && $("random").checked));
  if (board) {
    const groups = menuGroups();
    $("selection").hidden = false;
    $("selection").textContent = $("random").checked
      ? "Up to 6 categories from the full library."
      : groups
          .slice(0, 6)
          .map((g) => g[0])
          .join("  ·  ") +
        (groups.length > 6
          ? " · +" +
            (groups.length - 6) +
            " more. Six will be drawn from your selection."
          : "");
  }
}
function awaitRound(tile, onPlay) {
  clearTimeout(pollTimer);
  revision++;
  const preset = selectedMode();
  const label = tile
    ? tile.label + " · " + (tile.wager ?? tile.points) + " pts"
    : "Round " + (snapshot.n + 1) + " / " + snapshot.goal;
  screen.innerHTML =
    '<div class="eyebrow">' +
    escape(label) +
    "</div><h2>" +
    modes[preset][2] +
    "</h2><p>Use Next song, then press " +
    (isVisual(preset) ? "Show clue" : "Play") +
    ' when everyone is ready.</p><button class="plain" id="back">Back</button>';
  $("back").onclick = () => {
    if (busy) return;
    host.close();
    if (tile) {
      delete tile.wager;
      delete tile.free;
    }
    if (remoteBoard) pickTile();
    else if (snapshot) {
      const previous = snapshot;
      snapshot = null;
      render(previous);
      schedule();
    } else tile.back();
  };
  host.ready({
    preset,
    artists: tile ? tile.song.artists : hostSelection.artists,
    seconds: tile?.sec || 30,
    label,
    onPlay,
  });
}
let remoteBoard,
  activeTile,
  revision = 0;
let room = location.hash.slice(1),
  key,
  tracks = [],
  songs = [],
  snapshot,
  offset = 0,
  pollTimer,
  clockTimer,
  busy = false;
const audio = new Audio();
let audioURL, cutoff;
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const error = (msg) => ($("error").textContent = msg);
const message = (e) => error(e.message || "Please try again.");
function script(src) {
  return new Promise((ok, no) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = ok;
    tag.onerror = () => no(Error("Reload to try again."));
    document.head.append(tag);
  });
}
function stop() {
  audio.pause();
  clearTimeout(cutoff);
}
function prepare(song) {
  stop();
  if (audioURL) URL.revokeObjectURL(audioURL);
  audioURL = URL.createObjectURL(song.file);
  audio.src = audioURL;
}
async function play(seconds) {
  stop();
  audio.currentTime = 0;
  await audio.play();
  cutoff = setTimeout(stop, seconds * 1000);
}
function readTags(file) {
  return new Promise((resolve) => {
    const fallback = setTimeout(() => resolve({}), 4000);
    const finish = (v) => {
      clearTimeout(fallback);
      resolve(v);
    };
    try {
      new jsmediatags.Reader(file)
        .setTagsToRead(["artist", "title", "genre"])
        .read({ onSuccess: (r) => finish(r.tags), onError: () => finish({}) });
    } catch {
      finish({});
    }
  });
}
async function addFiles() {
  const files = Array.from($("songs").files);
  if (!files.length) return;
  $("songs").disabled = $("create").disabled = true;
  error("");
  const unique = new Map(tracks.map((t) => [t.id, t]));
  for (let i = 0; i < files.length; i += 6) {
    $("count").textContent =
      "Reading " + Math.min(i + 6, files.length) + " / " + files.length + "…";
    const tags = await Promise.all(files.slice(i, i + 6).map(readTags));
    tags.forEach((tag, j) => {
      const file = files[i + j],
        parts = file.name.replace(/\.[^.]+$/, "").split(/\s+[-–—]\s+/);
      const artist = String(
        tag.artist || (parts.length > 1 ? parts[0] : "Unknown artist"),
      )
        .trim()
        .slice(0, 180);
      const title = String(
        tag.title || (parts.length > 1 ? parts.slice(1).join(" - ") : parts[0]),
      )
        .trim()
        .slice(0, 180);
      const id = norm(artist) + "|" + norm(title);
      const genre = String(tag.genre || genres.get(norm(artist)) || "Other");
      if (title && artist)
        unique.set(id, {
          file,
          artist,
          title,
          id,
          genre,
          arabic: arabic.has(norm(artist)) || /[\u0600-\u06ff]/.test(artist),
        });
    });
  }
  tracks = [...unique.values()];
  $("songs").value = "";
  $("songs").disabled = false;
  $("create").disabled = !tracks.length;
  $("count").textContent =
    tracks.length + " unique songs · Add more files anytime before starting.";
  if (board) options();
}
const genres = new Map(),
  arabic = new Set();
function categories() {
  const artist = new Map(),
    genre = new Map();
  for (const song of shuffled(tracks)) {
    const map = artist.size <= genre.size ? artist : genre;
    const label = map === artist ? song.artist : song.genre;
    if (!map.has(label)) map.set(label, []);
    map.get(label).push(song);
  }
  return mixedColumns([...artist, ...genre], artist.size);
}
function options() {
  $("selection").textContent = "Artists and genres from your files";
}
function setupBoard() {
  const groups = host ? menuGroups() : categories();
  const chosen = host
    ? mixedColumns(
        groups,
        ($("random").checked ? hostSelection.all : hostSelection.artists)
          .length,
      )
    : shuffled(groups).slice(0, 6);
  if (!chosen.length || chosen.length > 6)
    return error("Select one to six categories.");
  $("setup").hidden = true;
  error("");
  const seconds = [30, 20, 10, 5, 2],
    tiles = [];
  const columns = chosen.map(([label, pool]) => {
    const pick = shuffled(pool).slice(0, 5);
    return (
      '<div class="column"><h3>' +
      escape(label) +
      "</h3>" +
      pick
        .map((song, i) => {
          const level =
            pick.length === 1 ? 0 : Math.round((i * 4) / (pick.length - 1));
          const id =
            tiles.push({
              song,
              points: (level + 1) * 100,
              sec: seconds[level],
              label,
            }) - 1;
          return (
            '<button data-id="' +
            id +
            '">' +
            (level + 1) * 100 +
            "<small>" +
            seconds[level] +
            " sec</small></button>"
          );
        })
        .join("") +
      "</div>"
    );
  });
  for (const tile of shuffled(tiles).slice(0, 2)) tile.bonus = true;
  let turn = 0,
    left = tiles.length,
    scores = [0, 0];
  if ($("race").checked) {
    $("setup").hidden = false;
    remoteBoard = { tiles, columns };
    return createRoom(tiles.length);
  }
  function draw() {
    const winner =
      scores[0] === scores[1]
        ? "Tie game"
        : "Team " + (scores[0] > scores[1] ? 1 : 2) + " wins!";
    screen.innerHTML =
      '<div class="teams"><span>Team 1 <b>' +
      scores[0] +
      "</b></span><strong>" +
      (left ? "Team " + (turn + 1) + " picks" : winner) +
      "</strong><span>Team 2 <b>" +
      scores[1] +
      "</b></span></div>" +
      (left
        ? '<div class="board">' +
          columns.join("") +
          "</div><p>Pick a value and answer the clue. Miss and the other team can steal. Two hidden bonus tiles.</p>"
        : "<h1>" + winner + '</h1><button id="again">New board</button>');
    if (!left) {
      $("again").onclick = () => {
        screen.replaceChildren();
        $("setup").hidden = false;
      };
      return;
    }
    for (const b of screen.querySelectorAll("[data-id]")) {
      const tile = tiles[b.dataset.id];
      if (tile.used) {
        b.disabled = true;
        b.textContent = tile.used;
      } else
        b.onclick = () =>
          chooseTile(tile, turn, scores[turn], () => clue(tile));
    }
  }
  function clue(tile, song) {
    if (host && !song) {
      tile.back = draw;
      awaitRound(tile, (track) => clue(tile, track));
      return;
    }
    song = song || tile.song;
    const { sec, points, label } = tile;
    if (!host) prepare(song);
    screen.innerHTML =
      '<div class="eyebrow">Team ' +
      (turn + 1) +
      " · " +
      (tile.wager ?? points) +
      " points</div><h1>" +
      escape(label) +
      '</h1><div class="card"><button class="alt" id="play">▶ Play ' +
      sec +
      ' seconds</button><form><input id="guess" dir="auto" aria-label="Title" placeholder="Song title" maxlength="180" required autocomplete="off"><button>Lock in</button></form><button class="plain" id="pass">Pass</button></div>';
    const listen = () => {
      error("");
      play(sec).catch(() => error("Cannot play this file. Try again or pass."));
    };
    $("play").onclick = listen;
    if (host) $("play").hidden = true;
    else listen();
    let stealing = false;
    function resolve(win) {
      if (!win && !stealing) {
        scores[turn] -= tile.wager ?? 0;
        stealing = true;
        $("guess").value = "";
        screen.querySelector(".eyebrow").textContent =
          "Team " + (2 - turn) + " · Steal for " + points + " pts";
        screen.querySelector("h1").textContent = "Steal the song";
        $("pass").textContent = "Skip steal";
        screen.querySelector("form button").textContent = "Steal";
        $("guess").focus();
        return;
      }
      host?.close();
      stop();
      error("");
      const player = stealing ? 1 - turn : turn;
      const amount = stealing ? points : (tile.wager ?? points);
      if (win) scores[player] += amount;
      tile.used = win ? "T" + (player + 1) + " ✓" : "×";
      left--;
      screen.innerHTML =
        '<div class="eyebrow">' +
        (win
          ? "Team " +
            (player + 1) +
            (stealing ? " stole " : " +") +
            amount +
            " pts"
          : "No correct guesses") +
        (stealing && tile.wager
          ? " · Team " + (turn + 1) + " −" + tile.wager
          : "") +
        "</div><h1>" +
        escape(song.title) +
        "</h1><p>" +
        escape(song.artist) +
        '</p><button id="return">' +
        (left ? "Back to board" : "Final scores") +
        "</button>";
      turn = 1 - turn;
      $("return").onclick = draw;
    }
    $("pass").onclick = () => resolve(false);
    screen.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      resolve(isMatch($("guess").value, [song.title], song.arabic));
    };
  }
  draw();
}

async function api(action, body = {}) {
  const sent = Date.now();
  const res = await fetch("/.netlify/functions/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ room, key, action, ...body }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Connection interrupted");
  offset = data.now - (sent + Date.now()) / 2;
  return data;
}
async function request(action, body) {
  if (busy) return;
  const version = ++revision;
  busy = action !== "poll";
  clearTimeout(pollTimer);
  error("");
  try {
    const data = await api(action, body);
    if (revision !== version) return;
    if (action === "guess" && !data.locked && $("draft")) $("draft").value = "";
    render(data);
  } catch (e) {
    if (revision !== version) return;
    if (action === "start") stop();
    message(e);
  } finally {
    if (revision !== version) return;
    busy = false;
    schedule();
  }
}
function schedule() {
  clearTimeout(pollTimer);
  const s = snapshot;
  if (!s || s.state === "final" || (!guest && s.state === "reveal")) return;
  const wait =
    s.state === "listen" || s.state === "guess"
      ? Math.min(
          guest ? 1600 : 900,
          Math.max(400, s.end - Date.now() - offset + 120),
        )
      : 1500;
  pollTimer = setTimeout(() => request("poll"), wait);
}
function teamBar(s) {
  if (!s.teams) return "";
  const [a, b] = s.totals;
  return (
    '<div class="teams"><span>Team 1 <b>' +
    a +
    "</b></span><strong>" +
    (s.state === "final"
      ? a === b
        ? "Tie game"
        : a > b
          ? "Team 1 wins!"
          : "Team 2 wins!"
      : guest
        ? "Team " + s.team
        : "Team race") +
    "</strong><span>Team 2 <b>" +
    b +
    "</b></span></div>"
  );
}
const playerName = (p) => (p.team ? "T" + p.team + " · " : "") + escape(p.name);
function podium(s) {
  return (
    '<div class="eyebrow">Final scores · ' +
    s.n +
    (s.n === 1 ? " round" : " rounds") +
    '</div><h1>Hall of fame</h1><div class="podium">' +
    [1, 0, 2]
      .filter((i) => s.players[i])
      .map((i) => {
        const p = s.players[i];
        return (
          '<div class="rank r' +
          i +
          '"><b>' +
          escape(p.name) +
          "</b><small>" +
          p.score +
          " pts</small><strong>" +
          (i + 1) +
          "</strong></div>"
        );
      })
      .join("") +
    '</div><div class="results">' +
    s.players
      .map(
        (p, i) =>
          "<article" +
          (p.name === s.me ? ' class="me"' : "") +
          "><div><b>#" +
          (i + 1) +
          " " +
          playerName(p) +
          "</b><strong>" +
          p.score +
          " pts</strong></div><div><em>" +
          p.badge[0] +
          "</em><small>" +
          p.hits +
          " / " +
          s.n +
          " correct</small></div><small>" +
          p.badge[1] +
          "</small></article>",
      )
      .join("") +
    "</div>"
  );
}
function render(s) {
  const preset = s.mode || "title";
  const [modeName, answerLabel, task, description] = modes[preset];
  const untimed = preset === "lyrics" || preset === "double";
  const prev = snapshot;
  snapshot = s;
  $("setup").hidden = true;
  if (guest) localStorage.setItem("couch:" + room, key);
  if (s.state === "lobby") {
    if (prev?.state === "lobby" && prev.players.length === s.players.length)
      return;
    const url = location.origin + location.pathname + "#" + room;
    screen.innerHTML =
      '<div class="lobby"><div><div class="eyebrow">' +
      s.goal +
      (s.goal === 1 ? " round · " : " rounds · ") +
      (s.board ? "Team Board" : s.teams ? "Team race" : "Free for all") +
      " · " +
      modeName +
      "</div><h1>" +
      (guest ? "You’re in!" : "Scan to join") +
      "</h1><p>" +
      (guest
        ? untimed
          ? description
          : s.board
            ? "Your team gets one answer. A miss gives the other team a steal."
            : s.teams
              ? "Listen to the TV. Keep guessing until your team scores. Misses cost 3 seconds."
              : "Guess during the music and for 15 seconds after. Misses cost 3 seconds."
        : "Use your phone camera. One name per player.") +
      "</p>" +
      '<div class="chips">' +
      s.players.map((p) => "<span>" + playerName(p) + "</span>").join("") +
      "</div>" +
      (guest
        ? "<p>Waiting for the host…</p>"
        : '<button id="start" ' +
          (s.players.length &&
          (!s.teams || [1, 2].every((t) => s.players.some((p) => p.team === t)))
            ? ""
            : "disabled") +
          ">Start game · " +
          s.players.length +
          " joined</button>") +
      "</div>" +
      (guest
        ? ""
        : '<div><div id="qr"></div><button id="copy" class="plain">Copy invite link</button></div>') +
      "</div>";
    if (!guest) {
      const qr = qrcode(0, "M");
      qr.addData(url);
      qr.make();
      $("qr").innerHTML = qr.createSvgTag({ scalable: true });
      $("copy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          $("copy").textContent = "Copied!";
        } catch {
          error(url);
        }
      };
      $("start").onclick = remoteBoard ? pickTile : start;
    }
    return;
  }
  const header =
    '<div id="liveTeams">' +
    teamBar(s) +
    '</div><div class="eyebrow">Round ' +
    s.n +
    " / " +
    s.goal +
    " · " +
    modeName +
    (guest ? " · " + escape(s.me) : "") +
    "</div>";
  if (s.state === "final" || s.state === "reveal") {
    host?.close();
    stop();
    clearInterval(clockTimer);
    if (prev?.state === s.state && prev.n === s.n) return;
    const answer =
      "<h2>" + escape(s.title) + "</h2><p>" + escape(s.artist) + "</p>";
    screen.innerHTML =
      s.state === "final"
        ? teamBar(s) +
          podium(s) +
          "<p>Last answer</p>" +
          answer +
          '<a class="exit" href="./">Back to game</a>'
        : header +
          answer +
          '<div class="chips">' +
          s.players
            .map((p) => "<span>" + playerName(p) + " · +" + p.gain + "</span>")
            .join("") +
          "</div>" +
          (guest
            ? "<p>Waiting for the next track…</p>"
            : '<button id="start">Play round ' +
              (s.n + 1) +
              '</button><button id="end" class="plain">End early</button>');
    if (s.correct || s.lost || s.locked) {
      const notice = document.createElement("div");
      notice.className = "eyebrow";
      notice.textContent =
        (s.correct
          ? "Correct! Locked in ✓"
          : s.locked
            ? "Your team scored ✓"
            : "") +
        (s.lost ? "  Team " + s.owner + " lost " + s.lost + " pts" : "");
      screen.prepend(notice);
    }
    if ($("start")) {
      $("start").onclick = remoteBoard ? pickTile : start;
      $("end").onclick = () => {
        if (confirm("Show final scores now?")) request("finish", { n: s.n });
      };
    }
    return;
  }
  if (!prev || prev.n !== s.n) {
    screen.innerHTML =
      header +
      '<div id="ring"><b id="clock"></b></div><h2 id="status"></h2>' +
      (guest
        ? '<form id="answer"><input maxlength="180" dir="auto" id="draft" required placeholder="Song title" aria-label="Song title" autocomplete="off" spellcheck="false"><button id="send" disabled>Lock in</button></form><p>' +
          (s.teams
            ? s.board
              ? "One guess per team. Miss and the other team can steal."
              : "Race the other team. A miss means a 3-second timeout."
            : "Guess as often as you like. Misses cost 3 seconds. Faster answers earn more points.") +
          "</p>"
        : "<p>" +
          s.duration / 1000 +
          " seconds of music · 15 more seconds to submit</p>");
    if (guest) {
      $("draft").placeholder = answerLabel;
      $("draft").setAttribute("aria-label", answerLabel);
      if (preset !== "title")
        screen.querySelector("p").textContent = description;
    } else if (isVisual(preset)) {
      const area = document.createElement("div");
      $("ring").before(area);
      host.renderClue(area, s.open - s.duration - offset);
      screen.querySelector("p").textContent =
        preset === "lyrics"
          ? description
          : task + " · 15 extra seconds to answer";
    }
    if (untimed && !guest) {
      const end = document.createElement("button");
      end.id = "closeClue";
      end.className = "plain";

      screen.append(end);
    }
    if (s.board && s.wager != null) {
      const label = document.createElement("div");
      label.className = "eyebrow";
      label.textContent = "Team " + s.owner + " wagered " + s.wager + " pts";
      $("ring").before(label);
    }
    if (guest)
      $("answer").onsubmit = (e) => {
        e.preventDefault();
        if (!$("send").disabled && !busy)
          request("guess", { text: $("draft").value, n: s.n });
      };
  }
  $("liveTeams").innerHTML = teamBar(s);
  if (!guest && untimed) {
    const end = $("closeClue");
    end.textContent = "End this round";
    end.onclick = () => {
      if (confirm("Reveal the answer and end this round?"))
        request("closeClue", { n: s.n });
    };
  }
  function tick() {
    const now = Date.now() + offset,
      listen = now < s.open,
      left = Math.max(0, (listen ? s.open : s.end) - now);
    if (!listen && !guest) stop();
    $("clock").textContent = Math.ceil(left / 1000);
    $("ring").classList.toggle("go", !listen);
    $("ring").style.setProperty(
      "--arc",
      left / (listen ? s.duration / 100 : 150) + "%",
    );
    if (preset === "lyrics") {
      const elapsed = Math.max(0, now - s.open + s.duration);
      const remaining = 15000 - (elapsed % 15000);
      const exhausted = 1 + Math.floor(elapsed / 15000) >= s.words;
      $("clock").textContent = exhausted ? "∞" : Math.ceil(remaining / 1000);
      $("ring").classList.toggle("go", !exhausted);
      $("ring").style.setProperty(
        "--arc",
        exhausted ? "100%" : remaining / 150 + "%",
      );
      screen.querySelector("p").textContent = exhausted
        ? "All clues shown · Guesses are still open"
        : "Next word in " +
          Math.ceil(remaining / 1000) +
          "s · Watch the host screen";
    }
    if (preset === "double") {
      if (!listen) {
        $("clock").textContent = "∞";
        $("ring").style.setProperty("--arc", "100%");
      }
      screen.querySelector("p").textContent = description;
    }
    const cooldown = Math.ceil((s.retry - now) / 1000);
    const waiting = s.board && guest && s.turn !== s.team;
    $("status").textContent = s.correct
      ? "Correct! Locked in ✓"
      : s.locked
        ? "Your team scored ✓"
        : !left
          ? "Time’s up!"
          : s.board
            ? (s.steal ? "Steal · " : "") + "Team " + s.turn + " to answer"
            : cooldown > 0
              ? "Miss · retry in " + cooldown + "s"
              : listen || untimed
                ? task
                : "Last chance!";
    if (guest) {
      if (s.partial && !waiting && !s.locked && left && !(cooldown > 0))
        $("status").textContent = "1 of 2 · Name the other song";
      $("draft").disabled = s.locked || waiting || !left;
      $("send").disabled = waiting || cooldown > 0 || s.locked || !left;
      $("send").textContent = s.locked
        ? "Locked ✓"
        : waiting
          ? "Other team’s turn"
          : cooldown > 0
            ? "Retry in " + cooldown + "s"
            : s.steal
              ? "Steal"
              : "Lock in";
    }
    if (!left) clearInterval(clockTimer);
  }
  clearInterval(clockTimer);
  clockTimer = setInterval(tick, 125);
  tick();
}
function pickTile() {
  revision++;
  clearTimeout(pollTimer);
  screen.innerHTML =
    teamBar(snapshot) +
    '<div class="eyebrow">Team ' +
    ((snapshot.n % 2) + 1) +
    ' picks</div><div class="board">' +
    remoteBoard.columns.join("") +
    "</div>";
  for (const b of screen.querySelectorAll("[data-id]")) {
    const tile = remoteBoard.tiles[b.dataset.id];
    b.disabled = !!tile.used;
    b.onclick = () => {
      activeTile = tile;
      const turn = snapshot.n % 2;
      chooseTile(tile, turn, snapshot.totals[turn], start);
    };
  }
}
async function start() {
  if (busy) return;
  if (host) {
    return awaitRound(activeTile, async (song) => {
      const n = snapshot.n;
      await request("start", {
        n,
        ...song,
        value: activeTile?.points,
        wager: activeTile?.wager,
        seconds: activeTile?.sec,
      });
      if (snapshot.n > n) {
        if (activeTile) activeTile.used = true;
      } else if ($("back")) $("back").click();
    });
  }
  revision++;
  clearTimeout(pollTimer);
  const n = snapshot.n,
    song = activeTile?.song || songs[n];
  if ($("start")) $("start").disabled = true;
  try {
    prepare(song);
    await play(activeTile?.sec || 30);
    await request("start", {
      n,
      title: song.title,
      artist: song.artist,
      arabic: song.arabic,
      value: activeTile?.points,
      wager: activeTile?.wager,
      seconds: activeTile?.sec,
    });
    if (activeTile && snapshot.n > n) activeTile.used = true;
  } catch {
    error(
      "This file could not play. Select a playable audio format or replace the track.",
    );
    if (songs.length > snapshot.goal) {
      songs[n] = songs.pop();
      error("Track replaced. Tap play again.");
    }
  }
  if ($("start")) $("start").disabled = false;
}
async function createRoom(goal) {
  if (busy) return;
  room =
    Date.now() + "-" + crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  key = crypto.randomUUID();
  songs = shuffled(tracks);
  await request("create", {
    goal,
    board,
    mode: selectedMode(),
    teams: $("race").checked,
  });
}
async function init() {
  $("mode").textContent = board ? "Team Board" : "Couch Play";
  if (guest) {
    key = localStorage.getItem("couch:" + room) || crypto.randomUUID();
    const info = await api("info");
    if (info.board) $("mode").textContent = "Team Board";
    screen.innerHTML =
      '<div class="eyebrow">' +
      (info.board ? "Team Board" : info.teams ? "Team race" : "Free for all") +
      '</div><h1>Join the party</h1><form class="card"><input id="name" required maxlength="22" autocomplete="nickname" aria-label="Player name" placeholder="Your name" dir="auto">' +
      (info.teams
        ? '<label>Choose a team<select id="team"><option value="1">Team 1</option><option value="2">Team 2</option></select></label>'
        : "") +
      "<button>Join game</button></form>";
    screen.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      request("join", {
        name: $("name").value,
        team: Number($("team")?.value),
      });
    };
    if (localStorage.getItem("couch:" + room)) request("poll");
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && snapshot && snapshot.state !== "final")
        request("poll");
    });
    return;
  }
  if (!host && !new URLSearchParams(location.search).has("files")) {
    location.replace(
      "./?party" +
        (board ? "&board" : "") +
        (new URLSearchParams(location.search).has("teams") ? "&teams" : ""),
    );
    return;
  }
  $("count").hidden = false;
  document.querySelector(".upload").hidden = !!host;
  if (board) $("modePicker").remove();
  $("setup").hidden = false;
  $("kicker").textContent = board
    ? "Two teams · One board"
    : "Free for all · Up to 20 players";
  $("title").textContent = board ? "Pick your battle" : "Couch Play";
  $("intro").textContent = board
    ? "Take turns picking a category and naming the song."
    : "Open on the TV. Friends scan a QR code, listen together for 30 seconds and get 15 seconds to answer on their phones.";
  $(board ? "boardOptions" : "roomOptions").hidden = false;
  $("rounds").value = localStorage.gts_length || "10";
  $("rounds").onchange = () =>
    ($("custom").hidden = $("rounds").value !== "-1");
  $("random").onchange = () => ($("selection").hidden = $("random").checked);
  if (board) {
    $("rules").textContent =
      "Each team has one shot per tile. The other team can steal after a miss.";
    $("raceLabel").lastChild.textContent = " Join teams by QR";
  }
  $("create").textContent = board ? "Build board" : "Open lobby";
  $("create").onclick = async () => {
    if (board) return setupBoard();
    const value = Number($("rounds").value),
      goal = value === -1 ? Number($("custom").value) : value || tracks.length;
    if (!Number.isInteger(goal) || goal < 1 || goal > 100)
      return error("Choose 1–100 rounds.");
    if (!host && goal > tracks.length)
      return error("Add more tracks or select fewer rounds.");
    remoteBoard = null;
    await createRoom(goal);
  };
  $("race").onchange = () => {
    $("rules").hidden =
      !$("race").checked ||
      selectedMode() === "double" ||
      (!board && selectedMode() === "lyrics");
    if (!board)
      $("kicker").textContent = $("race").checked
        ? "Team race · Up to 20 players"
        : "Free for all · Up to 20 players";
  };
  $("race").checked =
    new URLSearchParams(location.search).has("teams") ||
    localStorage.gts_teams === "true";
  $("race").onchange();
  if (host) {
    document.querySelector(".upload").remove();
    $("intro").textContent = board
      ? "Take turns picking a clue. Use your saved artists or draw random categories."
      : "Choose artists, open a lobby and scan the QR code to join from your phone.";
    $("pick").hidden = false;
    $("pick").onclick = () => host.choose(refreshMenu);
    $("random").onchange = refreshMenu;
    $("rounds").querySelector('[value="0"]').remove();
    if (!$("rounds").value) $("rounds").value = "10";
    $("count").textContent = "Reading your artist selection…";
    await script("vendor/qr.js");
    if (!board) setupModes();
    refreshMenu();
    return;
  }
  $("songs").disabled = true;
  await Promise.all([
    script("vendor/tags.js"),
    script("folders.js"),
    script("vendor/qr.js"),
  ]);
  for (const [language, folders] of Object.entries(window.FOLDERS))
    for (const [label, names] of Object.entries(folders))
      for (const name of names) {
        genres.set(norm(name), label);
        if (language === "Arabic") arabic.add(norm(name));
      }
  $("songs").disabled = false;
  $("songs").onchange = addFiles;
}
init().catch(message);
