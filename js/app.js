/**
 * app.js — Main application bootstrap & interaction logic
 *
 * Responsibilities:
 *  - Boot the opening scene with staggered text reveals
 *  - Handle choice selection → save to state → transition to exterior
 *  - Sound toggle
 *  - Set exterior greeting text based on selected choice
 */

(function () {
  'use strict';

  // ── Choice greeting maps
  const EXTERIOR_GREETINGS = {
    1: "Whatever you lost — it did not wash ashore here.\nBut something else did.",
    2: "The light you followed was real. It has been here longer than you can imagine.",
    3: "This place is not on any map. And yet you recognize it, don't you?",
    4: "No one arrives here by accident. The sea only carries those it chooses.",
  };

  // ── DOM references
  const soundBtn     = document.getElementById('soundToggle');
  const line1        = document.getElementById('line1');
  const line2        = document.getElementById('line2');
  const choicesNav   = document.getElementById('choicesNav');
  const choiceBtns   = document.querySelectorAll('.choice');
  const extGreeting  = document.getElementById('exteriorGreeting');
  const approachBtn  = document.getElementById('approachBtn');

  // ── Boot
  function boot() {
    // Show opening scene immediately (no fade in needed — starts at opacity 0 body)
    SceneManager.showInitial('opening');

    // Stagger text reveals
    setTimeout(() => line1.classList.add('is-visible'), 800);
    setTimeout(() => line2.classList.add('is-visible'), 2600);
    setTimeout(() => choicesNav.classList.add('is-visible'), 4200);
  }

  // ── Choice interaction
  choiceBtns.forEach(btn => {
    btn.addEventListener('click', onChoiceSelect);
    // Keyboard: Enter / Space
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onChoiceSelect.call(btn, e);
      }
    });
  });

  function onChoiceSelect(e) {
    const choiceNum  = parseInt(this.dataset?.choice ?? e.currentTarget?.dataset?.choice, 10)
                     || parseInt(e.currentTarget?.dataset?.choice, 10);
    const targetBtn  = e.currentTarget || this;
    const num        = parseInt(targetBtn.dataset.choice, 10);

    if (!num) return;

    // Save to state
    LighthouseState.set({ arrivalChoice: num });

    // Set exterior greeting
    extGreeting.textContent = EXTERIOR_GREETINGS[num] || EXTERIOR_GREETINGS[4];

    // Disable choices immediately (prevent double-click)
    choiceBtns.forEach(b => {
      b.disabled = true;
      b.style.pointerEvents = 'none';
    });

    // Cinematic transition to exterior
    SceneManager.transitionTo('exterior', { duration: 1600, hold: 600 });
  }

  // ── Sound toggle
  soundBtn.addEventListener('click', () => {
    const nowOn = LighthouseAudio.toggle();
    soundBtn.setAttribute('aria-pressed', String(nowOn));
    LighthouseState.set({ soundEnabled: nowOn });
  });

  // ── "Approach the door" (placeholder for next scene)
  if (approachBtn) {
    approachBtn.addEventListener('click', () => {
      // Future: transition to interior scene
      // SceneManager.transitionTo('interior');
      approachBtn.textContent = 'The door is locked. Or perhaps it was never a door at all.';
      approachBtn.disabled = true;
      approachBtn.style.opacity = '.4';
    });
  }

  // ── State subscriber (for future use)
  LighthouseState.subscribe((state) => {
    // React to state changes (extend here for new scenes)
  });

  // ── Handle browser back/forward gracefully
  window.addEventListener('popstate', () => {
    // No-op; this is a single-page experience
  });

  // ── Init
  boot();

})();
