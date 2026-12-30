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
  dock.append(status, $("next"), $("play"));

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
    $("play").hidden = !ready;
    if (ready) {
      $("playLbl").textContent = "Play " + pending.seconds + "s";
      status.textContent = pending.label;
    } else {
      if ($("next").textContent === "Choose artists")
        $("next").textContent = "Try again";
      status.textContent = $("next").disabled
        ? "Finding a song…"
        : $("msg").textContent;
    }
  }
  new MutationObserver(updateControls).observe($("msg"), { childList: true });
  audio.addEventListener("playing", () => {
    if (!pending || !round || started) return;
    started = true;
    const { track, arabic, keys } = round;
    keys.forEach((k) => partySeen.add(k));
    dock.hidden = true;
    pending.onPlay({
      title: titleOf(track),
      artist: track.artist.name,
      arabic,
    });
  });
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
    ready({ artists, label, seconds, onPlay }) {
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
