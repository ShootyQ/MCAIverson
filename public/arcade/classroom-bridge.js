/* Game engines share classroom profile storage, but their old site chrome is
   never shown. The parent owns the game picker, progress, navigation and saves. */
(() => {
  const origin = location.origin;
  const routes = ["play", "race", "farm", "pinball"];
  let initialized = false;
  let loaded = false;
  let state = {};
  let assignment = null;
  window.classroomAttempt = (game) =>
    send("attempt", { game, eventId: crypto.randomUUID() });
  const send = (type, payload = {}) =>
    parent.postMessage(
      { source: "classroom-arcade", type, ...payload },
      origin,
    );
  window.classroomResult = (game, value, board) =>
    send("result", { game, value, board });
  const memoryStorage = {
    getItem(key) {
      if (assignment && key === "multiply-arcade-tables")
        return JSON.stringify(assignment.tables);
      return state[key] ?? null;
    },
    setItem(key, value) {
      if (assignment && key === "multiply-arcade-tables") return;
      if (!key.startsWith("multiply-arcade-")) return;
      state[key] = String(value);
      send("state", { state });
    },
    removeItem(key) {
      delete state[key];
      send("state", { state });
    },
    clear() {
      state = {};
      send("state", { state });
    },
    key(index) {
      return Object.keys(state)[index] ?? null;
    },
    get length() {
      return Object.keys(state).length;
    },
  };
  function leave() {
    if (loaded) location.hash = "hub";
    send("leave", { state });
  }
  function focusable() {
    return [
      ...document.querySelectorAll(
        'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]',
      ),
    ].filter((el) => el.getClientRects().length && !el.closest("[inert]"));
  }
  document.addEventListener("click", (event) => {
    if (event.target.closest?.('a[href="#hub"]')) {
      event.preventDefault();
      leave();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
      if (!document.getElementById("hint-panel")?.hidden) {
        document.getElementById("resume")?.click();
        return;
      }
      event.preventDefault();
      leave();
    }
    if (event.key === "Tab" && !document.querySelector("dialog[open]")) {
      const controls = focusable();
      if (
        (!event.shiftKey && document.activeElement === controls.at(-1)) ||
        (event.shiftKey && document.activeElement === controls[0])
      ) {
        event.preventDefault();
        send("focus-back");
      }
    }
  });
  window.addEventListener("message", async (event) => {
    if (event.origin !== origin || event.source !== parent) return;
    const data = event.data;
    if (data?.type === "classroom-close" && initialized) {
      leave();
      return;
    }
    if (data?.type === "classroom-focus-last" && loaded) {
      focusable().at(-1)?.focus();
      return;
    }
    if (
      data?.type === "classroom-play" &&
      loaded &&
      routes.includes(data.game)
    ) {
      location.hash = data.game;
      return;
    }
    if (
      initialized ||
      data?.type !== "classroom-init" ||
      !routes.includes(data.game)
    )
      return;
    initialized = true;
    state = data.state || {};
    assignment = data.assignment || null;
    window.classroomAssignment = assignment;
    document.documentElement.classList.add("classroom-game");
    Object.defineProperty(window, "localStorage", { value: memoryStorage });
    location.hash = data.game;
    try {
      for (const file of [
        "game.js",
        "racers.js",
        "farm-scene.js",
        "farm-trials.js",
        "pinball.js",
        "farm.js",
      ]) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = file;
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      }
      if (assignment)
        for (const id of [
          "tables-button",
          "race-tables",
          "pinball-tables",
          "farm-progress-button",
        ])
          document.getElementById(id).hidden = true;
      loaded = true;
      send("loaded");
    } catch {
      send("error");
    }
  });
  if (parent !== window) send("ready");
  else
    document.querySelector("main").innerHTML =
      "<h1>Open these games from the classroom site.</h1><p>Sign in to your student profile before playing.</p>";
})();
