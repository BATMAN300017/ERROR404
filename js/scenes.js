/**
 * scenes.js — Scene management system
 * Controls which scene is visible and handles transitions between scenes:
 *   - opening
 *   - exterior
 *   - floor1 (The Entrance)
 *   - floor2 (The Staircase)
 *   - floor3 (The Windows)
 *   - floor4 (The Signal Room)
 *   - floor5 (The Lantern Room)
 */

const SceneManager = (() => {
  'use strict';

  function getScenes() {
    return {
      opening:  document.getElementById('scene-opening'),
      exterior: document.getElementById('scene-exterior'),
      interior: document.getElementById('scene-floor1'), // alias for backward compatibility
      floor1:   document.getElementById('scene-floor1'),
      floor2:   document.getElementById('scene-floor2'),
      floor3:   document.getElementById('scene-floor3'),
      floor4:   document.getElementById('scene-floor4'),
      floor5:   document.getElementById('scene-floor5'),
    };
  }

  const overlay = document.getElementById('transitionOverlay');

  // Which canvas controller belongs to which scene
  const CANVAS_CONTROLLERS = {
    opening:  () => window.OpeningCanvas,
    exterior: () => window.ExteriorCanvas,
    interior: () => window.Floor1Canvas,
    floor1:   () => window.Floor1Canvas,
    floor2:   () => window.Floor2Canvas,
    floor3:   () => window.Floor3Canvas,
    floor4:   () => window.Floor4Canvas,
    floor5:   () => window.Floor5Canvas,
  };

  let activeScene = null;
  let _activeController = null;

  // ── Show first scene (no transition)
  function showInitial(sceneId) {
    const scenes = getScenes();
    const el = scenes[sceneId];
    if (!el) return;
    el.classList.add('is-active');
    activeScene = sceneId;
    const ctrl = CANVAS_CONTROLLERS[sceneId]?.();
    if (ctrl) { _activeController = ctrl; ctrl.init(); }
  }

  // ── Transition to a new scene
  function transitionTo(sceneId, { duration = 1400, hold = 400 } = {}) {
    return new Promise((resolve) => {
      if (sceneId === activeScene) { resolve(); return; }

      const scenes = getScenes();
      const nextEl = scenes[sceneId];
      if (!nextEl) {
        console.warn('Scene not found:', sceneId);
        resolve();
        return;
      }

      // Update state
      LighthouseState.set({ currentScene: sceneId });
      if (sceneId.startsWith('floor')) {
        const floorNum = parseInt(sceneId.replace('floor', ''), 10);
        LighthouseState.set({ currentFloor: floorNum });
        LighthouseState.unlockFloor(floorNum);
      }

      // 1. Fade to black
      overlay.classList.remove('fade-out');
      overlay.classList.add('fade-in');

      setTimeout(() => {
        // 2. During black: hide old, stop old canvas
        const oldEl = activeScene ? scenes[activeScene] : null;
        if (oldEl) {
          oldEl.classList.remove('is-active');
          _activeController?.stop?.();
          _activeController = null;
        }

        // Start the new scene's canvas while still black
        const ctrl = CANVAS_CONTROLLERS[sceneId]?.();
        if (ctrl) { _activeController = ctrl; ctrl.init(); }

        nextEl.classList.add('is-active');
        activeScene = sceneId;

        // 3. Brief hold in black, then fade in
        setTimeout(() => {
          overlay.classList.remove('fade-in');
          overlay.classList.add('fade-out');

          setTimeout(() => {
            resolve();
          }, duration);
        }, hold);

      }, duration);
    });
  }

  function getCurrentScene() {
    return activeScene;
  }

  return { showInitial, transitionTo, getCurrentScene };
})();

window.SceneManager = SceneManager;
