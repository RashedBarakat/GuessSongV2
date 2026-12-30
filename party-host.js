// Scoring overlay for the main game's manual player. Only round metadata
// crosses the frame boundary. The overlay has no media or provider access.
const partyParams = new URLSearchParams(location.search);
const partyHost = partyParams.has("party");
if (partyHost) {
  document.body.classList.add("hosting");
  const frame = document.createElement("iframe");
  frame.title = "Party scoreboard";
  frame.id = "partyFrame";
  const dock = document.createElement("div");
  dock.id = "partyDock";
  dock.hidden = true;
  const status = document.createElement("span");
  const show = document.createElement("button");
  show.hidden = true;
  show.id = "showClue";
  show.textContent = "Show clue";
  dock.append(status, $("next"), $("play"), show);

  document.body.append(frame, dock);
  const main = document.querySelector("main");
  main.hidden = true;
  const partySeen = new Set();
  let pending = null,
    started = false;
  // Keep the private solo run intact when leaving a room.
  mode = "classic";
  target = "title";
  goal = 0;
  log = [];
  seen = partySeen;
  teams = false;
  function updateControls() {
    if (!pending || started) return;
    const ready = !!round && !unavailable.has(round.track.id);
    $("next").hidden = ready;
    $("play").hidden = !ready || visual();
    show.hidden = !ready || !visual();
    if (ready) {
      $("playLbl").textContent = "Play " + pending.seconds + "s";
      status.textContent = pending.label;
    } else {
      if ($("next").textContent === "Choose artists")
        $("next").textContent = "Try again";
      status.textContent = $("msg").textContent;
    }
  }
  new MutationObserver(updateControls).observe($("msg"), { childList: true });
  function lyricSteps(puzzle) {
    return (puzzle.lines || [puzzle]).flatMap(({ words, hints }) => {
      const allowed = new Set(hints);
      return words.flatMap((word, i) =>
        allowed.has(i) ? [{ word, line: words, index: i }] : [],
      );
    });
  }
  function begin() {
    if (!pending || !round || started) return;
    started = true;
    const { track, arabic, keys } = round;
    keys.forEach((k) => partySeen.add(k));
    dock.hidden = true;
    const tracks = round.tracks || [track];
    const aliases = (values) =>
      [
        ...new Set(
          values.filter(
            (a) => typeof a === "string" && a.trim() && a.length <= 180,
          ),
        ),
      ].slice(0, 24);
    const answers =
      target === "cover"
        ? [[track.album.title]]
        : target === "artist"
          ? [aliases([...artistAnswers(track, ALIASES), round.sourceArtist])]
          : tracks.map((t) =>
              aliases([
                titleOf(t),
                t.title,
                ...(tracks.length === 1 ? round.extra : []),
              ]),
            );
    pending.onPlay({
      title: (target === "cover"
        ? track.album.title
        : tracks.map(titleOf).join(" + ")
      ).slice(0, 180),
      artist: tracks
        .map((t) => t.artist.name)
        .join(" + ")
        .slice(0, 180),
      words: target === "lyrics" ? lyricSteps(round.puzzle).length : undefined,
      answers,
      arabic,
    });
  }
  audio.addEventListener("playing", () => {
    if (!visual()) begin();
  });
  show.onclick = begin;
  let revealTimer;
  function scrollLyrics(container, current, startTime) {
    const steps = lyricSteps(current.puzzle);
    container.className = "textPuzzle";
    container.setAttribute("aria-live", "polite");
    let previous,
      shown = 0;
    function reveal() {
      if (!pending || round !== current || !container.isConnected) return;
      const elapsed = Math.max(0, Date.now() - startTime);
      const count = Math.min(steps.length, 1 + Math.floor(elapsed / 15000));
      while (shown < count) {
        const { word, line, index } = steps[shown++];
        if (previous !== line) {
          const row = document.createElement("div");
          row.dir = "auto";
          line.forEach(() => {
            const slot = document.createElement("span");
            slot.textContent = "____";
            row.append(slot, " ");
          });
          container.append(row);
          previous = line;
        }
        container.querySelector(".latest")?.classList.remove("latest");
        const slot = container.lastElementChild.children[index];
        slot.textContent = word;
        slot.className = "latest";
      }
      const slot = container.querySelector(".latest");
      if (slot) {
        const pos = slot.getBoundingClientRect(),
          box = container.getBoundingClientRect();
        container.scrollTo({
          top:
            container.scrollTop +
            pos.top -
            box.top -
            (box.height - pos.height) / 2,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      }
      if (shown < steps.length)
        revealTimer = setTimeout(
          reveal,
          Math.max(20, startTime + shown * 15000 - Date.now()),
        );
    }
    reveal();
  }
  function renderClue(container, startTime = Date.now()) {
    if (!visual() || !round) return;
    const current = round;
    if (target === "lyrics") return scrollLyrics(container, current, startTime);
    if (target === "cover") {
      container.className = "albumPuzzle";
      container.append(current.img, ...$("coverBoard").querySelectorAll("i"));
    }
    let step = 0;
    function reveal() {
      if (round !== current || !container.isConnected) return;
      if (current.img) {
        const visible = [4, 8, 13, 18, 23][step];
        container
          .querySelectorAll("i")
          .forEach(
            (el, i) =>
              (el.style.opacity = current.tiles[i] < visible ? "0" : "1"),
          );
      }
      if (++step < 5) revealTimer = setTimeout(reveal, pending.seconds * 200);
    }
    reveal();
  }
  window.scoring = {
    catalog: () => ({
      artists: sel.artists.slice(),
      all: ALL_ARTISTS.slice(),
      folders: FOLDERS,
      counts: Object.fromEntries(
        ALL_ARTISTS.map((a) => [a, artInfo[a].ids.length]),
      ),
    }),
    choose(cb) {
      $("picker").addEventListener("close", cb, { once: true });
      openPicker();
    },
    renderClue,
    ready({ artists, label, seconds, onPlay, preset = "title" }) {
      ({ mode, target } = presetSettings(preset));
      show.hidden = true;
      ++generation;
      round = null;
      pending = { label, seconds, onPlay };
      started = false;
      SRC = artists.map((v) => ({ t: "artist", v }));
      dock.hidden = false;
      $("play").hidden = true;
      $("next").hidden = false;
      $("next").disabled = false;
      $("next").textContent = "Next song →";
      status.textContent = label;

      dock.scrollIntoView({ block: "nearest" });
    },
    close() {
      ++generation;
      clearTimeout(revealTimer);
      pending = null;
      dock.hidden = true;
      stopClip();
    },
    duration: () => pending?.seconds,
  };
  frame.src =
    "party.html?embedded" +
    (partyParams.has("board") ? "&board" : "") +
    (partyParams.has("teams") ? "&teams" : "");
}
