// Shared by the room function, host and phone clients.
(function (root) {
  const modes = {
    title: [
      "Classic",
      "Song title",
      "Name the song",
      "Listen to the clip and guess the title.",
    ],
    cover: [
      "Album Cover",
      "Album title",
      "Name the album",
      "Watch the tiles disappear on the host screen.",
    ],
    double: [
      "Double Trouble",
      "Either song title",
      "Name both songs",
      "Submit one title at a time. Each miss costs you 3 seconds. Keep guessing until both are found.",
    ],
    artist: [
      "Guess the Artist",
      "Artist name",
      "Name the artist",
      "Identify the performer from the clip.",
    ],
    lyrics: [
      "Lyrics",
      "Song title",
      "Name the song",
      "Watch the host screen. One word appears every 15 seconds until everyone solves it.",
    ],
    instrumental: [
      "Instrumental",
      "Song title",
      "Name the song",
      "Identify the song from its backing track.",
    ],
    vocals: [
      "Vocals Only (Song)",
      "Song title",
      "Name the song",
      "Identify the song from its isolated vocals.",
    ],
    "vocals-artist": [
      "Vocals Only (Artist)",
      "Artist name",
      "Name the artist",
      "Identify the performer from isolated vocals.",
    ],
  };
  function match(text, groups, arabic, matcher) {
    const exact = groups.findIndex((group) =>
      group.some((t) => t.trim().toLowerCase() === text.trim().toLowerCase()),
    );
    return (
      1 +
      (exact >= 0
        ? exact
        : groups.findIndex((group) => matcher(text, group, arabic)))
    );
  }
  const rules = { modes, match };
  if (typeof module !== "undefined") module.exports = rules;
  else root.partyRules = rules;
})(globalThis);
