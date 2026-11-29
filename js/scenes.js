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

  function getOverlay() {
    return document.getElementById('transitionOverlay');
  }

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
  let _isTransitioning = false;
  let _currentTransitionPromise = null;

  // ── Show first scene (no transition)
  function showInitial(sceneId) {
    const scenes = getScenes();
    const el = scenes[sceneId];
    if (!el) {
      console.warn('[SceneManager] Initial scene element not found:', sceneId);
      return;
    }

    // Ensure only this scene has is-active
    Object.values(scenes).forEach(s => {
      if (s && s !== el) s.classList.remove('is-active');
    });

    el.classList.add('is-active');
    activeScene = sceneId;

    try {
      const ctrl = CANVAS_CONTROLLERS[sceneId]?.();
      if (ctrl) {
        _activeController = ctrl;
        ctrl.init();
      }
    } catch (err) {
      console.error(`[SceneManager] Error initializing canvas for initial scene "${sceneId}":`, err);
    }
  }

  // ── Transition to a new scene
  function transitionTo(sceneId, { duration = 600, hold = 150 } = {}) {
    if (sceneId === activeScene && !_isTransitioning) {
      return Promise.resolve();
    }

    if (_isTransitioning) {
      // Rapid repeated clicks: return active transition promise to prevent state corruption
      return _currentTransitionPromise || Promise.resolve();
    }

    const scenes = getScenes();
    const nextEl = scenes[sceneId];
    if (!nextEl) {
      console.warn('[SceneManager] Scene not found:', sceneId);
      return Promise.resolve();
    }

    const overlay = getOverlay();
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animDuration = prefersReducedMotion ? 50 : duration;
    const animHold = prefersReducedMotion ? 50 : hold;

    _isTransitioning = true;

    _currentTransitionPromise = new Promise((resolve) => {
      let isSettled = false;
      const settle = () => {
        if (isSettled) return;
        isSettled = true;
        _isTransitioning = false;
        _currentTransitionPromise = null;
        if (overlay) {
          overlay.classList.remove('fade-in');
          overlay.classList.remove('fade-out');
        }
        resolve();
      };

      // Watchdog timeout to prevent overlay from getting permanently stuck
      const maxTimeout = animDuration * 2 + animHold + 1200;
      const watchdog = setTimeout(() => {
        console.warn(`[SceneManager] Transition watchdog triggered for scene: ${sceneId}`);
        settle();
      }, maxTimeout);

      // 1. Fade to black
      if (overlay) {
        overlay.classList.remove('fade-out');
        overlay.classList.add('fade-in');
      }

      setTimeout(() => {
        // 2. During black: deactivate all other scenes, stop old canvas
        try {
          _activeController?.stop?.();
        } catch (err) {
          console.error('[SceneManager] Error stopping active canvas:', err);
        }
        _activeController = null;

        Object.values(scenes).forEach(s => {
          if (s && s !== nextEl) s.classList.remove('is-active');
        });

        // Start new scene canvas
        try {
          const ctrl = CANVAS_CONTROLLERS[sceneId]?.();
          if (ctrl) {
            _activeController = ctrl;
            ctrl.init();
          }
        } catch (err) {
          console.error(`[SceneManager] Error initializing canvas for scene "${sceneId}":`, err);
        }

        nextEl.classList.add('is-active');
        activeScene = sceneId;

        // Synchronize state with scene activation
        if (window.LighthouseState) {
          LighthouseState.set({ currentScene: sceneId });
          if (sceneId.startsWith('floor')) {
            const floorNum = parseInt(sceneId.replace('floor', ''), 10);
            LighthouseState.set({ currentFloor: floorNum });
            LighthouseState.unlockFloor(floorNum);
          }
        }

        // 3. Brief hold in black, then fade in
        setTimeout(() => {
          if (overlay) {
            overlay.classList.remove('fade-in');
            overlay.classList.add('fade-out');
          }

          setTimeout(() => {
            clearTimeout(watchdog);
            settle();
          }, animDuration);
        }, animHold);

      }, animDuration);
    });

    return _currentTransitionPromise;
  }

  function getCurrentScene() {
    return activeScene;
  }

  return { showInitial, transitionTo, getCurrentScene };
})();

window.SceneManager = SceneManager;
