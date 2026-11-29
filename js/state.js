/**
 * state.js — Application-wide state store
 * Tiny observable store; tracks scene, floor progress, discovered clues,
 * radio frequency, and arrival choice.
 */

const LighthouseState = (() => {
  const _state = {
    soundEnabled: false,
    currentScene: 'opening',   // 'opening' | 'exterior' | 'floor1'..'floor5'
    currentFloor: 1,           // 1 to 5
    highestFloorUnlocked: 1,   // progresses as user explores
    arrivalChoice: null,        // 1–4, set when user picks a choice
    visitTimestamp: Date.now(),
    discoveredClues: {},       // object keys for discovered items
    radioFrequency: 400.0,     // Floor 4 tuner frequency
    radioUnlocked: false,      // true when secret 404.5 transmission is heard
    terminalActivated: false,  // Floor 5 terminal status
  };

  const _listeners = [];

  function get(key) {
    return key ? _state[key] : { ..._state };
  }

  function set(updates) {
    Object.assign(_state, updates);
    _listeners.forEach(fn => fn({ ..._state }, updates));
  }

  function markClue(id, text) {
    if (!_state.discoveredClues[id]) {
      _state.discoveredClues[id] = text;
      _listeners.forEach(fn => fn({ ..._state }, { discoveredClues: _state.discoveredClues }));
    }
  }

  function hasClue(id) {
    return !!_state.discoveredClues[id];
  }

  function unlockFloor(floorNum) {
    if (floorNum > _state.highestFloorUnlocked) {
      _state.highestFloorUnlocked = floorNum;
      _listeners.forEach(fn => fn({ ..._state }, { highestFloorUnlocked: floorNum }));
    }
  }

  function subscribe(fn) {
    _listeners.push(fn);
    return () => {
      const idx = _listeners.indexOf(fn);
      if (idx > -1) _listeners.splice(idx, 1);
    };
  }

  return { get, set, markClue, hasClue, unlockFloor, subscribe };
})();

// Expose globally
window.LighthouseState = LighthouseState;
