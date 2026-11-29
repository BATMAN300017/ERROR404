/**
 * state.js — Application-wide state store
 * Tiny observable store; no framework needed.
 */

const LighthouseState = (() => {
  const _state = {
    soundEnabled: false,
    currentScene: 'opening',   // 'opening' | 'exterior' | future scenes
    arrivalChoice: null,        // 1–4, set when user picks a choice
    visitTimestamp: Date.now(),
  };

  const _listeners = [];

  function get(key) {
    return key ? _state[key] : { ..._state };
  }

  function set(updates) {
    Object.assign(_state, updates);
    _listeners.forEach(fn => fn({ ..._state }, updates));
  }

  function subscribe(fn) {
    _listeners.push(fn);
    return () => {
      const idx = _listeners.indexOf(fn);
      if (idx > -1) _listeners.splice(idx, 1);
    };
  }

  return { get, set, subscribe };
})();

// Expose globally
window.LighthouseState = LighthouseState;
