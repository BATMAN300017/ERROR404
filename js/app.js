/**
 * app.js — Main application bootstrap & interaction logic
 *
 * Scenes: opening → exterior (arrival) → interior (ground floor) → ...
 * The arrivalChoice (1–4) persists through all scenes and subtly
 * influences each one.
 */

(function () {
  'use strict';

  // ══════════════════════════════════════════════════════════════
  // EXTERIOR — Personalized dialogue (single line, choice-driven)
  // ══════════════════════════════════════════════════════════════
  const EXTERIOR_DIALOGUE = {
    1: "Some things wash ashore. Others never leave.",
    2: "Some lights are not meant to be followed.",
    3: "Memories are the hardest things to recover.",
    4: "Then perhaps you belong here.",
  };

  // ══════════════════════════════════════════════════════════════
  // INTERIOR — Wall carving subtly echoes the choice
  // ══════════════════════════════════════════════════════════════
  const INTERIOR_ECHOES = {
    1: "Whatever was lost did not end up here.<br/>Something else did.",
    2: "The light has been burning for longer than memory.<br/>It was not lit for you.",
    3: "Some places remember you even when you've forgotten them.",
    4: "There are no accidents at the edge of the map.",
  };

  // ══════════════════════════════════════════════════════════════
  // DOM REFERENCES
  // ══════════════════════════════════════════════════════════════
  const soundBtn       = document.getElementById('soundToggle');
  const line1          = document.getElementById('line1');
  const line2          = document.getElementById('line2');
  const choicesNav     = document.getElementById('choicesNav');
  const choiceBtns     = document.querySelectorAll('.choice');

  // Exterior
  const extLine1       = document.getElementById('extLine1');
  const extDialogue    = document.getElementById('extDialogue');
  const rockInscription = document.getElementById('rockInscription');
  const rockText       = document.getElementById('rockText');
  const exteriorFooter = document.getElementById('exteriorFooter');
  const enterBtn       = document.getElementById('enterBtn');

  // Interior
  const interiorLine1  = document.getElementById('interiorLine1');
  const interiorLine2  = document.getElementById('interiorLine2');
  const interiorLine3  = document.getElementById('interiorLine3');
  const interiorCarving = document.getElementById('interiorCarving');
  const climbBtn       = document.getElementById('climbBtn');

  // ══════════════════════════════════════════════════════════════
  // BOOT
  // ══════════════════════════════════════════════════════════════
  function boot() {
    SceneManager.showInitial('opening');

    // Staggered opening text reveals
    setTimeout(() => line1.classList.add('is-visible'), 800);
    setTimeout(() => line2.classList.add('is-visible'), 2600);
    setTimeout(() => choicesNav.classList.add('is-visible'), 4200);
  }

  // ══════════════════════════════════════════════════════════════
  // CHOICE SELECTION → transition to exterior
  // ══════════════════════════════════════════════════════════════
  choiceBtns.forEach(btn => {
    btn.addEventListener('click', onChoiceSelect);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onChoiceSelect.call(btn, e);
      }
    });
  });

  function onChoiceSelect(e) {
    const targetBtn = e.currentTarget || this;
    const num = parseInt(targetBtn.dataset.choice, 10);
    if (!num) return;

    // Persist choice throughout the experience
    LighthouseState.set({ arrivalChoice: num });

    // Lock choices
    choiceBtns.forEach(b => {
      b.disabled = true;
      b.style.pointerEvents = 'none';
    });

    // Transition → then run exterior entry sequence
    SceneManager.transitionTo('exterior', { duration: 1600, hold: 700 })
      .then(() => runExteriorEntry(num));
  }

  // ══════════════════════════════════════════════════════════════
  // EXTERIOR ENTRY SEQUENCE
  // Staggered reveals: dialogue → rock hint → enter button
  // ══════════════════════════════════════════════════════════════
  function runExteriorEntry(choiceNum) {
    // 1. Personalized first line (after a cinematic beat)
    setTimeout(() => {
      const text = EXTERIOR_DIALOGUE[choiceNum] || EXTERIOR_DIALOGUE[4];
      extLine1.textContent = text;
      extLine1.classList.add('is-visible');
    }, 1200);

    // 2. Rock inscription hint appears
    setTimeout(() => {
      rockInscription.classList.add('is-visible');
    }, 3200);

    // 3. Enter button appears
    setTimeout(() => {
      exteriorFooter.classList.add('is-visible');
    }, 5000);
  }

  // ══════════════════════════════════════════════════════════════
  // ROCK INSCRIPTION — hover / tap to reveal
  // ══════════════════════════════════════════════════════════════
  if (rockInscription) {
    // Reveal on hover
    rockInscription.addEventListener('mouseenter', revealInscription);
    rockInscription.addEventListener('focus',      revealInscription);
    rockInscription.addEventListener('mouseleave', concealInscription);
    rockInscription.addEventListener('blur',       concealInscription);

    // Toggle on tap (mobile)
    let inscriptionOpen = false;
    rockInscription.addEventListener('click', () => {
      inscriptionOpen = !inscriptionOpen;
      if (inscriptionOpen) {
        revealInscription();
      } else {
        concealInscription();
      }
    });

    // Keyboard enter/space
    rockInscription.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inscriptionOpen = !inscriptionOpen;
        inscriptionOpen ? revealInscription() : concealInscription();
      }
    });
  }

  function revealInscription() {
    if (!rockText) return;
    rockText.setAttribute('aria-hidden', 'false');
    rockInscription.classList.add('inscription--open');
  }

  function concealInscription() {
    if (!rockText) return;
    // Only conceal on mouse leave if it wasn't tapped open
    // (tap keeps it open — handled by inscriptionOpen flag above)
    if (!rockInscription.classList.contains('inscription--tapped')) {
      rockInscription.classList.remove('inscription--open');
      rockText.setAttribute('aria-hidden', 'true');
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ENTER THE LIGHTHOUSE → interior
  // ══════════════════════════════════════════════════════════════
  if (enterBtn) {
    enterBtn.addEventListener('click', onEnterLighthouse);
    enterBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onEnterLighthouse();
      }
    });
  }

  function onEnterLighthouse() {
    if (!enterBtn || enterBtn.disabled) return;
    enterBtn.disabled = true;

    const choiceNum = LighthouseState.get('arrivalChoice') || 4;

    SceneManager.transitionTo('interior', { duration: 2000, hold: 900 })
      .then(() => runInteriorEntry(choiceNum));
  }

  // ══════════════════════════════════════════════════════════════
  // INTERIOR ENTRY SEQUENCE
  // ══════════════════════════════════════════════════════════════
  function runInteriorEntry(choiceNum) {
    // Update the wall carving echo based on choice
    if (interiorCarving) {
      interiorCarving.innerHTML =
        '"' + (INTERIOR_ECHOES[choiceNum] || INTERIOR_ECHOES[4]) + '"';
    }

    // Stagger lines
    setTimeout(() => interiorLine1?.classList.add('is-visible'), 900);
    setTimeout(() => interiorLine2?.classList.add('is-visible'), 2600);
    setTimeout(() => interiorLine3?.classList.add('is-visible'), 4200);
    setTimeout(() => interiorCarving?.classList.add('is-visible'), 5600);
    setTimeout(() => climbBtn?.classList.add('is-visible'), 7200);
  }

  // ══════════════════════════════════════════════════════════════
  // CLIMB THE STAIRS (placeholder for next scene)
  // ══════════════════════════════════════════════════════════════
  if (climbBtn) {
    climbBtn.addEventListener('click', () => {
      climbBtn.disabled = true;
      climbBtn.textContent = 'The stairs ascend into darkness. Something waits above.';
      climbBtn.style.opacity = '.4';
      // Future: SceneManager.transitionTo('stairwell');
    });
  }

  // ══════════════════════════════════════════════════════════════
  // SOUND TOGGLE
  // ══════════════════════════════════════════════════════════════
  soundBtn.addEventListener('click', () => {
    const nowOn = LighthouseAudio.toggle();
    soundBtn.setAttribute('aria-pressed', String(nowOn));
    LighthouseState.set({ soundEnabled: nowOn });
  });

  // ══════════════════════════════════════════════════════════════
  // STATE SUBSCRIBER
  // ══════════════════════════════════════════════════════════════
  LighthouseState.subscribe((state) => {
    // Future: react to state transitions for new scenes
  });

  window.addEventListener('popstate', () => { /* single-page, no-op */ });

  // ── Init
  boot();

})();
