/**
 * scenes.js — Scene management system
 * Controls which scene is visible and handles transitions between scenes.
 * Designed to be extended with additional scenes as the story grows.
 */

const SceneManager = (() => {
  'use strict';

  const SCENES = {
    opening:  document.getElementById('scene-opening'),
    exterior: document.getElementById('scene-exterior'),
    interior: document.getElementById('scene-interior'),
  };

  const overlay = document.getElementById('transitionOverlay');

  // Which canvas controller belongs to which scene
  const CANVAS_CONTROLLERS = {
    opening:  () => window.OpeningCanvas,
    exterior: () => window.ExteriorCanvas,
    interior: () => window.InteriorCanvas,
  };

  let activeScene = null;
  let _activeController = null;

  // ── Show first scene (no transition)
  function showInitial(sceneId) {
    const el = SCENES[sceneId];
    if (!el) return;
    el.classList.add('is-active');
    activeScene = sceneId;
    const ctrl = CANVAS_CONTROLLERS[sceneId]?.();
    if (ctrl) { _activeController = ctrl; ctrl.init(); }
  }

  // ── Transition to a new scene
  // Returns a promise that resolves when the new scene is fully visible.
  function transitionTo(sceneId, { duration = 1400, hold = 400 } = {}) {
    return new Promise((resolve) => {
      if (sceneId === activeScene) { resolve(); return; }

      const nextEl = SCENES[sceneId];
      if (!nextEl) { resolve(); return; }

      // 1. Fade to black
      overlay.classList.remove('fade-out');
      overlay.classList.add('fade-in');

      setTimeout(() => {
        // 2. During black: hide old, start new canvas
        const oldEl = activeScene ? SCENES[activeScene] : null;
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

          // Resolve after fade-out completes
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
