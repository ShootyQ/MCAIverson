/* Classroom integration. Upstream game files are loaded only after the parent
   has hydrated this student's state. No anonymous/shared game storage is read. */
(() => {
  const origin = location.origin;
  let initialized = false;
  let state = {};
  const send = (type, payload) => parent.postMessage({ source: 'classroom-arcade', type, ...payload }, origin);
  window.classroomResult = (game, value, board) => send('result', { game, value, board });
  const memoryStorage = {
    getItem(key) { return state[key] ?? null; },
    setItem(key, value) {
      if (!key.startsWith('multiply-arcade-')) return;
      state[key] = String(value); send('state', { state });
    },
    removeItem(key) { delete state[key]; send('state', { state }); },
    clear() { state = {}; send('state', { state }); },
    key(index) { return Object.keys(state)[index] ?? null; },
    get length() { return Object.keys(state).length; },
  };
  window.addEventListener('message', async event => {
    if (event.origin !== origin || event.source !== parent || initialized || event.data?.type !== 'classroom-init') return;
    initialized = true;
    state = event.data.state || {};
    Object.defineProperty(window, 'localStorage', { value: memoryStorage });
    for (const file of ['game.js', 'racers.js', 'farm-scene.js', 'farm-trials.js', 'pinball.js', 'farm.js']) {
      await new Promise((resolve,reject) => {
        const script = document.createElement('script'); script.src = file;
        script.onload = resolve; script.onerror = reject; document.head.append(script);
      }).catch(() => send('error', {message:'A game file could not load. Reload the arcade to try again.'}));
    }
    send('loaded', {});
  });
  if (parent !== window) send('ready', {});
  else document.querySelector('main').innerHTML = '<h1>Open these games from the classroom site.</h1><p>Sign in to your student profile before playing.</p>';
})();
