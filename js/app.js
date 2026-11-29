/**
 * app.js — Main application bootstrap & interaction logic
 *
 * Full Lighthouse Exploration:
 *   - Opening scene → Choice selection
 *   - Exterior scene → Weathered Rock & Door
 *   - Floor 1: The Entrance (Compass, Clock 4:04, Frame, Bottle)
 *   - Floor 2: The Staircase (Scratched walls, Step progression, Hidden inscription)
 *   - Floor 3: The Windows (4 Impossible Vistas & inscriptions)
 *   - Floor 4: The Signal Room (Analog Radio Dial, Static, Hidden transmission)
 *   - Floor 5: The Lantern Room (Revolving Beacon, Computer Terminal initialization)
 *   - Persistent HUD progress indicator and floor navigation
 */

(function () {
  'use strict';

  // ══════════════════════════════════════════════════════════════
  // NARRATIVE TEXT MAPS
  // ══════════════════════════════════════════════════════════════

  const EXTERIOR_DIALOGUE = {
    1: "Some things wash ashore. Others never leave.",
    2: "Some lights are not meant to be followed.",
    3: "Memories are the hardest things to recover.",
    4: "Then perhaps you belong here.",
  };

  const CHOICE_TEXTS = {
    1: "I was looking for something I lost.",
    2: "I followed a light that shouldn't exist.",
    3: "I was searching for a place I remember.",
    4: "I don't know how I got here.",
  };

  const FLOOR1_ECHOES = {
    1: "Whatever was lost did not end up here.<br/>Something else did.",
    2: "The light has been burning for longer than memory.<br/>It was not lit for you.",
    3: "Some places remember you even when you've forgotten them.",
    4: "There are no accidents at the edge of the map.",
  };

  const OBJECT_DISCOVERIES = {
    compass: {
      eyebrow: "FOUND ON SALVAGE TABLE",
      title: "ANCIENT BRASS COMPASS",
      body: "The needle spins without settling. It doesn't point north or south.\n\nIt twitches erratically, always aligning towards the central spiral staircase of the lighthouse.",
    },
    clock: {
      eyebrow: "RESTING ON STONE MANTEL",
      title: "STOPPED MARITIME CHRONOMETER",
      body: "The crystal face is cracked from corner to corner. The rusted iron hands are permanently locked at 4:04.\n\n\"The clocks stopped here. The sea did not.\"",
    },
    frame: {
      eyebrow: "HANGING SLANTED ON WALL",
      title: "EMPTY PHOTOGRAPH FRAME",
      body: "The dark velvet backing is damp with salt spray. The portrait that once lived here has faded into absolute, featureless white.\n\nBeneath the glass, faint pencil scratches read:\n\"Someone was here before you.\"",
    },
    bottle: {
      eyebrow: "RETRIEVED FROM FLOTSAM",
      title: "SALT-ENCRUSTED GLASS BOTTLE",
      body: "Inside the green glass is a tightly rolled scrap of nautical chart. Unfurling it reveals trembling handwriting in iron gall ink:\n\n\"If you're reading this, don't look down.\"",
    },
  };

  const WINDOW_DISCOVERIES = {
    1: {
      eyebrow: "NORTH-WEST MULLION",
      title: "WINDOW I: THE SUNNY BEACH",
      body: "Warm azure skies and golden sunlight pour across your skin. Gentle turquoise tide laps across dry, sun-baked sand.\n\nThere is no rain here. And yet, if you press your palm to the glass, you can still feel the cold thunder reverberating through the stone.",
    },
    2: {
      eyebrow: "NORTH-EAST MULLION",
      title: "WINDOW II: THE DISTANT LIGHTHOUSE",
      body: "Looking out across miles of tempestuous ocean, you see a dark rocky island with a towering black lighthouse silhouette.\n\nIts cold blue beacon rotates steadily, sweeping directly across your eyes.\n\n\"If you can see the lighthouse from here, you're standing in the wrong place.\"",
    },
    3: {
      eyebrow: "SOUTH-EAST MULLION",
      title: "WINDOW III: THE MOTIONLESS SHIP",
      body: "A three-masted wooden clipper sits suspended in perpetual grey fog. Its sails are furled tightly against the yards.\n\nThe ship does not rock. The water beneath its keel does not ripple. It has been waiting for centuries for a wind that never arrives.",
    },
    4: {
      eyebrow: "SOUTH-WEST MULLION",
      title: "WINDOW IV: THE ENDLESS ABYSS",
      body: "There is no horizon line. The dark ocean rises smoothly into the sky with zero stars, zero clouds, and zero reflection.\n\n\"The edge of the world was reached a long time ago. We just kept sailing anyway.\"",
    },
  };

  const RADIO_TRANSMISSIONS = {
    404.1: "Can anyone hear me?",
    404.2: "The light is not for ships.",
    404.4: "You weren't supposed to come this far.",
    404.5: "I THINK THE LIGHTHOUSE IS THE THING WE'RE LOOKING FOR.",
    404.7: "This station doesn't exist.",
    404.9: "The ocean is not outside.",
  };

  const FLOOR_NAMES = {
    1: "FLOOR I · THE ENTRANCE",
    2: "FLOOR II · THE STAIRCASE",
    3: "FLOOR III · THE WINDOWS",
    4: "FLOOR IV · THE SIGNAL ROOM",
    5: "FLOOR V · THE LANTERN ROOM",
  };

  // ══════════════════════════════════════════════════════════════
  // DOM REFERENCES
  // ══════════════════════════════════════════════════════════════

  const soundBtn         = document.getElementById('soundToggle');
  const hudFloorNav      = document.getElementById('hudFloorNav');
  const hudFloorName     = document.getElementById('hudFloorName');
  const hudFloorPills    = document.querySelectorAll('.floor-pill');
  const hudPrevBtn       = document.getElementById('hudPrevBtn');
  const hudNextBtn       = document.getElementById('hudNextBtn');
  const hudExitBtn       = document.getElementById('hudExitBtn');

  // Scene 1: Opening
  const line1            = document.getElementById('line1');
  const line2            = document.getElementById('line2');
  const choicesNav       = document.getElementById('choicesNav');
  const choiceBtns       = document.querySelectorAll('.choice');

  // Scene 2: Exterior
  const extLine1         = document.getElementById('extLine1');
  const rockInscription   = document.getElementById('rockInscription');
  const rockText         = document.getElementById('rockText');
  const exteriorFooter   = document.getElementById('exteriorFooter');
  const enterBtn         = document.getElementById('enterBtn');

  // Floor 1: The Entrance
  const floor1Carving    = document.getElementById('floor1Carving');
  const hotspots         = document.querySelectorAll('.hotspot');
  const ascendFloor2Btn  = document.getElementById('ascendFloor2Btn');
  const exitShoreBtn     = document.getElementById('exitShoreBtn');

  // Floor 2: The Staircase
  const scratchItems     = document.querySelectorAll('.scratch-item');
  const climbStairsBtn   = document.getElementById('climbStairsActionBtn');
  const revealingInscr   = document.getElementById('revealingInscription');
  const ascendFloor3Btn  = document.getElementById('ascendFloor3Btn');
  const descendFloor1Btn = document.getElementById('descendFloor1Btn');

  // Floor 3: The Windows
  const windowCards      = document.querySelectorAll('.window-card');
  const ascendFloor4Btn  = document.getElementById('ascendFloor4Btn');
  const descendFloor2Btn = document.getElementById('descendFloor2Btn');

  // Floor 4: The Signal Room
  const radioFreqVal     = document.getElementById('radioFreqVal');
  const radioDialSlider  = document.getElementById('radioDialSlider');
  const dialDownBtn      = document.getElementById('dialDownBtn');
  const dialUpBtn        = document.getElementById('dialUpBtn');
  const meterFill        = document.getElementById('meterFill');
  const transcriptStatus = document.getElementById('transcriptStatus');
  const transcriptMsg    = document.getElementById('transcriptMsg');
  const signalClueUnlocked = document.getElementById('signalClueUnlocked');
  const ascendFloor5Btn  = document.getElementById('ascendFloor5Btn');
  const descendFloor3Btn = document.getElementById('descendFloor3Btn');

  // Floor 5: The Lantern Room
  const terminalPowerBtn = document.getElementById('terminalPowerBtn');
  const terminalIdle     = document.getElementById('terminalIdle');
  const terminalActive   = document.getElementById('terminalActive');
  const terminalLog      = document.getElementById('terminalLog');
  const descendFloor4Btn = document.getElementById('descendFloor4Btn');
  const returnShoreBtn   = document.getElementById('returnShoreBtn');

  // Climax & Ending
  const climaxOverlay    = document.getElementById('climaxOverlay');
  const climaxNarrative  = document.getElementById('climaxNarrative');
  const narrativeLine1   = document.getElementById('narrativeLine1');
  const narrativeLine2   = document.getElementById('narrativeLine2');
  const narrativeLine3   = document.getElementById('narrativeLine3');
  const narrativeLine4   = document.getElementById('narrativeLine4');
  const narrativeLine5   = document.getElementById('narrativeLine5');
  const climaxVerdict    = document.getElementById('climaxVerdict');
  const climaxChoices    = document.getElementById('climaxChoices');
  const returnWorldBtn   = document.getElementById('returnWorldBtn');
  const stayLongerBtn    = document.getElementById('stayLongerBtn');
  const finalLingering   = document.getElementById('finalLingering');
  const finalExitBtn     = document.getElementById('finalExitBtn');

  // Universal Discovery Modal
  const discoveryModal   = document.getElementById('discoveryModal');
  const discoveryEyebrow = document.getElementById('discoveryEyebrow');
  const discoveryTitle   = document.getElementById('discoveryTitle');
  const discoveryBody    = document.getElementById('discoveryBody');
  const discoveryCloseBtn= document.getElementById('discoveryCloseBtn');

  let stairClimbCount = 0;

  // ══════════════════════════════════════════════════════════════
  // INITIAL BOOT
  // ══════════════════════════════════════════════════════════════

  function boot() {
    console.log('[The Last Lighthouse] Initializing interactive narrative experience...');
    if (document.getElementById('cinematicFilm')) {
      // Automatic 3D spectator cinema mode active: suppress legacy 2D canvas & interactive gameplay loops.
      return;
    }
    try {
      bindEvents();
      subscribeState();
    } catch (err) {
      console.error('[The Last Lighthouse] Error binding event handlers:', err);
    }

    try {
      SceneManager.showInitial('opening');
    } catch (err) {
      console.error('[The Last Lighthouse] Error displaying initial opening scene:', err);
    }

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tLine1 = prefersReducedMotion ? 50 : 800;
    const tLine2 = prefersReducedMotion ? 150 : 2600;
    const tChoices = prefersReducedMotion ? 250 : 4200;
    const tEscape = prefersReducedMotion ? 300 : 4600;

    setTimeout(() => line1?.classList.add('is-visible'), tLine1);
    setTimeout(() => line2?.classList.add('is-visible'), tLine2);
    setTimeout(() => choicesNav?.classList.add('is-visible'), tChoices);
    setTimeout(() => document.getElementById('openingEscape')?.classList.add('is-visible'), tEscape);
  }

  // ══════════════════════════════════════════════════════════════
  // EVENT BINDINGS
  // ══════════════════════════════════════════════════════════════

  function bindEvents() {
    // Sound toggle
    soundBtn?.addEventListener('click', () => {
      const nowOn = LighthouseAudio.toggle();
      soundBtn.setAttribute('aria-pressed', String(nowOn));
      LighthouseState.set({ soundEnabled: nowOn });
    });

    // Opening scene choices
    choiceBtns.forEach(btn => {
      btn.addEventListener('click', onOpeningChoice);
    });

    // Exterior rock inscription
    if (rockInscription) {
      rockInscription.addEventListener('mouseenter', revealRockInscription);
      rockInscription.addEventListener('focus', revealRockInscription);
      rockInscription.addEventListener('click', revealRockInscription);
    }

    // Exterior enter button -> Floor 1
    if (enterBtn) {
      enterBtn.addEventListener('click', () => {
        enterBtn.disabled = true;
        goToFloor(1);
      });
    }

    // Floor 1: Object inspection
    hotspots.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        inspectObject(target);
      });
    });

    ascendFloor2Btn?.addEventListener('click', () => goToFloor(2));
    exitShoreBtn?.addEventListener('click', () => {
      if (enterBtn) enterBtn.disabled = false;
      SceneManager.transitionTo('exterior');
    });

    // Floor 2: Staircase interactions
    scratchItems.forEach(item => {
      item.addEventListener('click', () => {
        const text = item.dataset.text;
        showDiscoveryModal("SCRATCHED INTO STONE", "WALL MARKING", `"${text}"`);
      });
    });

    climbStairsBtn?.addEventListener('click', onClimbStairs);
    ascendFloor3Btn?.addEventListener('click', () => goToFloor(3));
    descendFloor1Btn?.addEventListener('click', () => goToFloor(1));

    // Floor 3: Window cards
    windowCards.forEach(card => {
      card.addEventListener('click', () => {
        const winNum = parseInt(card.dataset.window, 10);
        inspectWindow(winNum);
      });
    });

    ascendFloor4Btn?.addEventListener('click', () => goToFloor(4));
    descendFloor2Btn?.addEventListener('click', () => goToFloor(2));

    // Floor 4: Radio tuner controls
    if (radioDialSlider) {
      radioDialSlider.addEventListener('input', (e) => {
        const freq = parseFloat(e.target.value);
        tuneRadio(freq);
      });
    }

    dialDownBtn?.addEventListener('click', () => {
      let val = parseFloat(radioDialSlider.value) - 0.1;
      val = Math.max(parseFloat(radioDialSlider.min), Math.round(val * 10) / 10);
      radioDialSlider.value = val.toFixed(1);
      tuneRadio(val);
    });

    dialUpBtn?.addEventListener('click', () => {
      let val = parseFloat(radioDialSlider.value) + 0.1;
      val = Math.min(parseFloat(radioDialSlider.max), Math.round(val * 10) / 10);
      radioDialSlider.value = val.toFixed(1);
      tuneRadio(val);
    });

    ascendFloor5Btn?.addEventListener('click', () => goToFloor(5));
    descendFloor3Btn?.addEventListener('click', () => goToFloor(3));

    // Floor 5: Terminal activation
    terminalPowerBtn?.addEventListener('click', activateTerminal);
    descendFloor4Btn?.addEventListener('click', () => goToFloor(4));
    returnShoreBtn?.addEventListener('click', () => {
      if (enterBtn) enterBtn.disabled = false;
      SceneManager.transitionTo('exterior');
    });

    // Final Revelation & Ending choices
    returnWorldBtn?.addEventListener('click', navigateHome);
    stayLongerBtn?.addEventListener('click', onStayLonger);
    finalExitBtn?.addEventListener('click', navigateHome);

    // Discovery Modal Close
    discoveryCloseBtn?.addEventListener('click', closeDiscoveryModal);
    discoveryModal?.addEventListener('click', (e) => {
      if (e.target === discoveryModal) closeDiscoveryModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && discoveryModal?.classList.contains('is-open')) {
        closeDiscoveryModal();
      }
    });

    // HUD Floor Nav Pills
    hudFloorPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const targetFloor = parseInt(pill.dataset.floor, 10);
        goToFloor(targetFloor);
      });
    });

    hudPrevBtn?.addEventListener('click', () => {
      const cur = LighthouseState.get('currentFloor') || 1;
      if (cur > 1) {
        goToFloor(cur - 1);
      } else {
        if (enterBtn) enterBtn.disabled = false;
        SceneManager.transitionTo('exterior');
      }
    });

    hudNextBtn?.addEventListener('click', () => {
      const cur = LighthouseState.get('currentFloor') || 1;
      const highest = LighthouseState.get('highestFloorUnlocked') || 1;
      if (cur < 5 && cur < highest + 1) goToFloor(cur + 1);
    });

    hudExitBtn?.addEventListener('click', () => {
      if (enterBtn) enterBtn.disabled = false;
      SceneManager.transitionTo('exterior');
    });
  }

  // ══════════════════════════════════════════════════════════════
  // OPENING & EXTERIOR FLOW
  // ══════════════════════════════════════════════════════════════

  function onOpeningChoice(e) {
    const btn = e.currentTarget;
    const choiceNum = parseInt(btn.dataset.choice, 10);
    if (!choiceNum) return;

    LighthouseState.set({ arrivalChoice: choiceNum });

    choiceBtns.forEach(b => {
      b.disabled = true;
      b.style.pointerEvents = 'none';
    });

    SceneManager.transitionTo('exterior', { duration: 1600, hold: 700 })
      .then(() => runExteriorSequence(choiceNum));
  }

  function runExteriorSequence(choiceNum) {
    if (enterBtn) enterBtn.disabled = false;
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tLine = prefersReducedMotion ? 100 : 1200;
    const tRock = prefersReducedMotion ? 200 : 3200;
    const tFooter = prefersReducedMotion ? 300 : 5000;

    setTimeout(() => {
      const text = EXTERIOR_DIALOGUE[choiceNum] || EXTERIOR_DIALOGUE[4];
      if (extLine1) {
        extLine1.textContent = text;
        extLine1.classList.add('is-visible');
      }
    }, tLine);

    setTimeout(() => {
      rockInscription?.classList.add('is-visible');
    }, tRock);

    setTimeout(() => {
      exteriorFooter?.classList.add('is-visible');
    }, tFooter);
  }

  function revealRockInscription() {
    if (!rockText) return;
    rockText.setAttribute('aria-hidden', 'false');
    rockInscription.classList.add('inscription--open');
    LighthouseState.markClue('rock_inscription', rockText.textContent.trim());
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR NAVIGATION SYSTEM
  // ══════════════════════════════════════════════════════════════

  function goToFloor(floorNum) {
    const sceneId = `floor${floorNum}`;
    SceneManager.transitionTo(sceneId, { duration: 1500, hold: 500 })
      .then(() => onFloorLoaded(floorNum));
  }

  function onFloorLoaded(floorNum) {
    LighthouseState.unlockFloor(floorNum);
    updateHUDNav(floorNum);

    // Floor-specific entry setup
    if (floorNum === 1) {
      const choice = LighthouseState.get('arrivalChoice') || 4;
      if (floor1Carving) {
        floor1Carving.innerHTML = `"${FLOOR1_ECHOES[choice] || FLOOR1_ECHOES[4]}"`;
      }
    } else if (floorNum === 4) {
      // Re-evaluate tuned frequency
      const freq = LighthouseState.get('radioFrequency') || 404.0;
      tuneRadio(freq);
    }
  }

  function updateHUDNav(floorNum) {
    if (!hudFloorNav) return;
    hudFloorNav.style.display = 'flex';

    hudFloorName.textContent = FLOOR_NAMES[floorNum] || `FLOOR ${floorNum}`;

    const highestUnlocked = LighthouseState.get('highestFloorUnlocked') || 1;

    hudFloorPills.forEach(pill => {
      const pFloor = parseInt(pill.dataset.floor, 10);
      pill.classList.toggle('is-active', pFloor === floorNum);
      pill.disabled = pFloor > highestUnlocked;
    });

    if (hudPrevBtn) {
      hudPrevBtn.textContent = floorNum === 1 ? '← SHORE' : '← DESCEND';
    }

    if (hudNextBtn) {
      hudNextBtn.disabled = floorNum >= 5 || floorNum >= highestUnlocked;
    }
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR 1: OBJECT INSPECTIONS
  // ══════════════════════════════════════════════════════════════

  function inspectObject(key) {
    const data = OBJECT_DISCOVERIES[key];
    if (!data) return;

    LighthouseState.markClue(`floor1_${key}`, data.title);
    LighthouseState.unlockFloor(2);
    updateHUDNav(1);
    LighthouseAudio.playDiscoveryChime();
    showDiscoveryModal(data.eyebrow, data.title, data.body);
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR 2: STAIRCASE CLIMBING & REVELATION
  // ══════════════════════════════════════════════════════════════

  function onClimbStairs() {
    stairClimbCount++;
    LighthouseAudio.playStep();
    window.Floor2Canvas?.advanceSteps();

    if (stairClimbCount >= 2) {
      revealingInscr?.classList.add('is-revealed');
      LighthouseState.markClue('floor2_revealed_inscription', revealingInscr.textContent.trim());
      LighthouseState.unlockFloor(3);
      updateHUDNav(2);
    }

    if (stairClimbCount >= 3) {
      ascendFloor3Btn?.classList.add('action-btn--highlight');
      ascendFloor3Btn.textContent = 'Ascend to Floor III: The Windows [ Stair End Reached ] →';
    }
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR 3: WINDOW INSPECTIONS
  // ══════════════════════════════════════════════════════════════

  function inspectWindow(windowId) {
    const data = WINDOW_DISCOVERIES[windowId];
    if (!data) return;

    LighthouseState.markClue(`floor3_window_${windowId}`, data.title);
    LighthouseState.unlockFloor(4);
    updateHUDNav(3);
    LighthouseAudio.playDiscoveryChime();
    showDiscoveryModal(data.eyebrow, data.title, data.body);
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR 4: ANALOG RADIO TUNER LOGIC
  // ══════════════════════════════════════════════════════════════

  function tuneRadio(freq) {
    const roundedFreq = Math.round(freq * 10) / 10;
    radioFreqVal.textContent = roundedFreq.toFixed(1);
    LighthouseState.set({ radioFrequency: roundedFreq });

    window.Floor4Canvas?.setFrequency(roundedFreq);

    // Check exact stations
    const transmission = RADIO_TRANSMISSIONS[roundedFreq];

    if (transmission) {
      // Signal strength peak
      meterFill.style.width = '95%';
      transcriptStatus.textContent = `[SIGNAL LOCKED // ${roundedFreq.toFixed(1)} MHz]`;
      transcriptMsg.textContent = `"${transmission}"`;
      LighthouseAudio.setRadioStatic(0.15, 0);

      // Secret Clue: 404.5 MHz
      if (roundedFreq === 404.5) {
        LighthouseState.set({ radioUnlocked: true });
        LighthouseState.unlockFloor(5);
        signalClueUnlocked.style.display = 'flex';
        ascendFloor5Btn.disabled = false;
        ascendFloor5Btn.classList.add('action-btn--highlight');
        LighthouseAudio.playDiscoveryChime();
        updateHUDNav(4);
      }
    } else {
      // Static noise
      const nearDistance = Math.min(
        ...Object.keys(RADIO_TRANSMISSIONS).map(k => Math.abs(roundedFreq - parseFloat(k)))
      );
      const proximity = Math.max(0.1, 1 - nearDistance * 2);
      meterFill.style.width = `${Math.round(proximity * 60)}%`;
      transcriptStatus.textContent = '[CARRIER DRIFT — STATIC NOISE]';
      transcriptMsg.textContent = '[UNINTELLIGIBLE STATIC AND SHIFTING WATER SOUNDS]';
      LighthouseAudio.setRadioStatic(0.65, nearDistance);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // FLOOR 5: COMPUTER TERMINAL ACTIVATION & FINAL REVELATION
  // ══════════════════════════════════════════════════════════════

  function activateTerminal() {
    if (!terminalPowerBtn) return;
    terminalPowerBtn.disabled = true;
    terminalIdle.style.display = 'none';
    terminalActive.style.display = 'block';

    window.Floor5Canvas?.setTerminalState(true);
    LighthouseAudio.playDiscoveryChime();
    LighthouseState.set({ terminalActivated: true });

    const arrivalChoiceNum = LighthouseState.get('arrivalChoice') || 4;
    const choiceText = CHOICE_TEXTS[arrivalChoiceNum] || CHOICE_TEXTS[4];

    // Phase 1: Terminal monitor flickers on
    terminalLog.textContent = 'SYSTEM RECOVERING...\n';

    setTimeout(() => {
      terminalLog.textContent += 'LOCATION: UNKNOWN\n';
    }, 800);

    setTimeout(() => {
      terminalLog.textContent += 'SIGNAL: UNSTABLE\n\n';
    }, 1800);

    // Phase 2: 404 THIS PLACE DOES NOT EXIST
    setTimeout(() => {
      terminalLog.textContent += '404\nTHIS PLACE DOES NOT EXIST.\n\n';

      // ENVIRONMENT TRANSFORMATION BEGINS
      // Lighthouse beam stops rotating, ocean still, fog vanishes, dark void appears
      window.Floor5Canvas?.startVoidTransition();
      LighthouseAudio.transitionToVoid();
    }, 3200);

    // Phase 3: The Terminal reveals the system truth
    setTimeout(() => {
      terminalLog.textContent += 'SYSTEM: UNKNOWN\n';
      terminalLog.textContent += 'LOCATION: UNDEFINED\n';
      terminalLog.textContent += 'REALITY STATUS: NOT FOUND\n';
      terminalLog.textContent += 'PAGE STATUS: NEVER EXISTED\n';
      terminalLog.textContent += 'VISITOR STATUS: UNEXPECTED\n\n';
    }, 5400);

    // Phase 4: Recalling visitor's original selected answer
    setTimeout(() => {
      terminalLog.textContent += `ORIGIN:\n"${choiceText}"\n`;
    }, 7600);

    // Phase 5: Fade in the Final Narrative sequence over the void
    setTimeout(() => {
      startFinalNarrative();
    }, 10200);
  }

  function startFinalNarrative() {
    // Hide HUD navigation for maximum cinematic immersion
    if (hudFloorNav) hudFloorNav.style.display = 'none';

    if (!climaxOverlay) return;
    climaxOverlay.style.display = 'flex';

    // Trigger visual fade-in of overlay
    requestAnimationFrame(() => {
      climaxOverlay.classList.add('is-visible');
    });

    // Reveal final narrative lines gradually with deliberate pauses
    setTimeout(() => narrativeLine1?.classList.add('is-visible'), 1200);
    setTimeout(() => narrativeLine2?.classList.add('is-visible'), 3200);
    setTimeout(() => narrativeLine3?.classList.add('is-visible'), 5200);
    setTimeout(() => narrativeLine4?.classList.add('is-visible'), 7200);
    setTimeout(() => {
      narrativeLine5?.classList.add('is-visible');
      LighthouseAudio.playDiscoveryChime();
    }, 9600);

    // Climax Verdict: "YOU WERE NEVER MEANT TO EXIST HERE."
    setTimeout(() => {
      // Softly dim the preceding narrative lines to focus attention on the verdict
      if (climaxNarrative) {
        climaxNarrative.style.opacity = '0.35';
        climaxNarrative.style.transition = 'opacity 2.5s var(--ease-cinematic)';
      }

      if (climaxVerdict) {
        climaxVerdict.style.display = 'flex';
        requestAnimationFrame(() => {
          climaxVerdict.classList.add('is-visible');
        });
      }
    }, 12800);
  }

  function onStayLonger() {
    if (climaxChoices) climaxChoices.style.display = 'none';
    if (finalLingering) {
      finalLingering.style.display = 'flex';
      requestAnimationFrame(() => {
        finalLingering.classList.add('is-visible');
      });
      LighthouseAudio.playDiscoveryChime();
    }
  }

  function navigateHome() {
    // Cinematic fade to black and return to homepage
    const overlay = document.getElementById('transitionOverlay');
    if (overlay) {
      overlay.classList.remove('fade-out');
      overlay.classList.add('fade-in');
    }

    setTimeout(() => {
      // Determine homepage URL
      const currentPath = window.location.pathname;
      const homeUrl = currentPath.includes('/ERROR404')
        ? '/ERROR404/'
        : '/';
      window.location.href = homeUrl;
    }, 1600);
  }

  // ══════════════════════════════════════════════════════════════
  // UNIVERSAL DISCOVERY MODAL
  // ══════════════════════════════════════════════════════════════

  function showDiscoveryModal(eyebrow, title, body) {
    if (!discoveryModal) return;
    discoveryEyebrow.textContent = eyebrow || 'DISCOVERY';
    discoveryTitle.textContent = title || '';
    discoveryBody.textContent = body || '';

    discoveryModal.classList.add('is-open');
    discoveryModal.setAttribute('aria-hidden', 'false');
  }

  function closeDiscoveryModal() {
    if (!discoveryModal) return;
    discoveryModal.classList.remove('is-open');
    discoveryModal.setAttribute('aria-hidden', 'true');
  }

  // ══════════════════════════════════════════════════════════════
  // STATE SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  function subscribeState() {
    LighthouseState.subscribe((state, updates) => {
      if (updates.currentScene) {
        if (!updates.currentScene.startsWith('floor')) {
          if (hudFloorNav) hudFloorNav.style.display = 'none';
        }
      }
    });
  }

  // Start app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
