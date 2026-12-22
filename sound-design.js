(() => {
  "use strict";

  const toggle = document.getElementById("soundToggle");
  const music = document.getElementById("backgroundScore");
  if (!toggle || !music) return;


  let enabled = false;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  let effectsContext = null;
  let effectsBus = null;
  let noiseBuffer = null;
  let scrollCueStarted = false;

  const TARGET_VOLUME = 0.36;
  const FADE_IN_MS = 2800;
  const FADE_OUT_MS = 1800;
  const LOOP_CROSSFADE_MS = 2400;

  music.volume = 0;
  music.loop = false;
  music.preload = "none";

  let activeDeck = music;
  let alternateDeck = null;
  let fadeFrame = 0;
  let fadeToken = 0;
  let loopTransition = false;

  const updateControl = (error = false) => {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled
      ? "Turn off background music"
      : "Turn on background music");
    toggle.title = error
      ? "Background music could not load"
      : enabled ? "Background music on — click to mute" : "Background music off — click to play";
    const label = toggle.querySelector(".sound-toggle__label");
    if (label) label.textContent = error ? "AUDIO ERROR" : enabled ? "MUSIC ON" : "MUSIC OFF";
  };

  const cancelVolumeRamp = () => {
    if (fadeFrame) cancelAnimationFrame(fadeFrame);
    fadeFrame = 0;
    fadeToken += 1;
    return fadeToken;
  };

  // Volume ramps use the media element's native volume control, avoiding
  // cross-origin Web Audio routing requirements for the hosted music file.
  const rampVolumes = (changes, duration, onComplete) => {
    const token = cancelVolumeRamp();
    const start = performance.now();
    const initial = changes.map(change => ({
      deck: change.deck,
      from: change.deck.volume,
      to: change.to
    }));

    const tick = now => {
      if (token !== fadeToken) return;
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      // Smoothstep easing avoids a hard-feeling linear fade at either end.
      const eased = progress * progress * (3 - 2 * progress);
      initial.forEach(item => {
        item.deck.volume = Math.max(0, Math.min(1, item.from + (item.to - item.from) * eased));
      });
      if (progress < 1) fadeFrame = requestAnimationFrame(tick);
      else {
        fadeFrame = 0;
        if (typeof onComplete === "function") onComplete();
      }
    };
    fadeFrame = requestAnimationFrame(tick);
  };

  const buildAlternateDeck = () => {
    if (alternateDeck) return alternateDeck;
    const trackUrl = music.currentSrc || music.src;
    if (!trackUrl) return null;
    alternateDeck = new Audio();
    alternateDeck.preload = "auto";
    alternateDeck.loop = false;
    alternateDeck.volume = 0;
    alternateDeck.src = trackUrl;
    alternateDeck.addEventListener("error", () => {
      // Native looping remains the fallback if the second copy cannot be fetched.
      activeDeck.loop = true;
      console.warn("AKITO loop crossfade unavailable; using native track looping.");
    });
    alternateDeck.load();
    alternateDeck.addEventListener("timeupdate", handleTimeUpdate);
    alternateDeck.addEventListener("ended", handleDeckEnded);
    return alternateDeck;
  };

  const prepareDeckForReplay = deck => {
    try { deck.pause(); } catch (_) {}
    try { deck.currentTime = 0; } catch (_) {}
    deck.volume = 0;
  };

  const startLoopCrossfade = async fromDeck => {
    if (!enabled || loopTransition || !Number.isFinite(fromDeck.duration)) return;
    const toDeck = fromDeck === music ? buildAlternateDeck() : music;
    if (!toDeck) {
      fromDeck.loop = true;
      return;
    }

    loopTransition = true;
    toDeck.loop = false;
    toDeck.volume = 0;
    try { toDeck.pause(); } catch (_) {}
    try { toDeck.currentTime = 0; } catch (_) {}

    try {
      await toDeck.play();
    } catch (error) {
      loopTransition = false;
      fromDeck.loop = true;
      console.warn("AKITO loop crossfade could not start; using native looping:", error);
      return;
    }

    if (!enabled) {
      toDeck.pause();
      toDeck.volume = 0;
      loopTransition = false;
      return;
    }

    const overlapMs = Math.max(650, Math.min(
      LOOP_CROSSFADE_MS,
      (fromDeck.duration - fromDeck.currentTime) * 1000
    ));
    rampVolumes([
      { deck: fromDeck, to: 0 },
      { deck: toDeck, to: TARGET_VOLUME }
    ], overlapMs, () => {
      fromDeck.pause();
      try { fromDeck.currentTime = 0; } catch (_) {}
      fromDeck.volume = 0;
      activeDeck = toDeck;
      loopTransition = false;
      // Keep the next deck buffered so the following transition is ready.
      if (fromDeck === music) {
        fromDeck.preload = "auto";
        try { fromDeck.load(); } catch (_) {}
      } else {
        fromDeck.preload = "auto";
        try { fromDeck.load(); } catch (_) {}
      }
    });
  };

  function handleTimeUpdate(event) {
    const deck = event.currentTarget;
    if (!enabled || deck !== activeDeck || loopTransition || deck.loop) return;
    if (!Number.isFinite(deck.duration) || deck.duration <= 0) return;
    const remaining = deck.duration - deck.currentTime;
    if (remaining > 0.15 && remaining <= (LOOP_CROSSFADE_MS / 1000) + 0.45) {
      startLoopCrossfade(deck);
    }
  }

  function handleDeckEnded(event) {
    const deck = event.currentTarget;
    if (!enabled || deck !== activeDeck || loopTransition) return;
    // Fallback for tracks where seeking or overlapping playback is unavailable.
    deck.currentTime = 0;
    deck.volume = 0;
    deck.play().then(() => {
      if (enabled) rampVolumes([{ deck, to: TARGET_VOLUME }], 700);
    }).catch(error => {
      enabled = false;
      updateControl(true);
      console.warn("AKITO background score ended unexpectedly:", error);
    });
  }

  music.addEventListener("timeupdate", handleTimeUpdate);
  music.addEventListener("ended", handleDeckEnded);

  const startMusic = () => {
    enabled = true;
    updateControl();
    cancelVolumeRamp();
    loopTransition = false;

    if (!alternateDeck) buildAlternateDeck();
    activeDeck = music;
    music.loop = false;
    music.volume = 0;

    const standby = alternateDeck;
    if (standby) prepareDeckForReplay(standby);

    music.play().then(() => {
      if (!enabled) {
        music.pause();
        return;
      }
      rampVolumes([{ deck: music, to: TARGET_VOLUME }], FADE_IN_MS);
    }).catch(error => {
      console.warn("AKITO background score could not start:", error);
      enabled = false;
      updateControl(true);
    });
  };

  const stopMusic = () => {
    enabled = false;
    updateControl();
    loopTransition = false;
    const decks = [music, alternateDeck].filter(Boolean);
    cancelVolumeRamp();
    rampVolumes(decks.map(deck => ({ deck, to: 0 })), FADE_OUT_MS, () => {
      decks.forEach(prepareDeckForReplay);
      activeDeck = music;
      loopTransition = false;
    });
    if (effectsBus && effectsContext) {
      effectsBus.gain.cancelScheduledValues(effectsContext.currentTime);
      effectsBus.gain.setTargetAtTime(0, effectsContext.currentTime, 0.08);
    }
  };

  toggle.addEventListener("click", () => {
    if (enabled) stopMusic();
    else startMusic();
  });

  music.addEventListener("error", () => {
    enabled = false;
    updateControl(true);
  });
  music.addEventListener("playing", () => {
    if (enabled) updateControl();
  });
  music.addEventListener("pause", () => {
    if (!enabled) updateControl();
  });

  // Small interface cues remain separate from the recorded background score.
  const initEffects = () => {
    if (!AudioCtor) return null;
    if (effectsContext) return effectsContext;
    try {
      effectsContext = new AudioCtor();
      effectsBus = effectsContext.createGain();
      effectsBus.gain.value = 0.13;
      effectsBus.connect(effectsContext.destination);
      const length = Math.max(1, Math.floor(effectsContext.sampleRate * 1.2));
      noiseBuffer = effectsContext.createBuffer(1, length, effectsContext.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.2 + white * 0.8;
        data[i] = last;
      }
      return effectsContext;
    } catch (_) {
      effectsContext = null;
      effectsBus = null;
      return null;
    }
  };

  const tone = (ctx, frequency, duration, level, type = "sine", delay = 0) => {
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(effectsBus);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.025);
  };

  const noise = (ctx, duration, filterType, frequency, level, delay = 0) => {
    if (!noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = noiseBuffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(effectsBus);
    source.start(start);
    source.stop(start + duration + 0.03);
  };

  const cue = callback => {
    if (!enabled) return;
    const ctx = initEffects();
    if (!ctx) return;
    const run = () => {
      if (enabled) {
        try { callback(ctx); } catch (error) { console.warn("AKITO interface cue failed:", error); }
      }
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run).catch(() => {});
  };

  const playEntry = () => {
    cue(ctx => {
      noise(ctx, 0.35, "lowpass", 210, 0.075);
      tone(ctx, 58, 0.9, 0.075, "triangle", 0.04);
      tone(ctx, 392, 0.11, 0.025, "sine", 0.18);
    });
  };
  const playTap = () => {
    cue(ctx => tone(ctx, 560, 0.055, 0.018, "sine"));
  };
  const playPaper = () => {
    cue(ctx => {
      noise(ctx, 0.12, "bandpass", 1250, 0.018);
      tone(ctx, 410, 0.09, 0.012, "sine", 0.02);
    });
  };
  const playGrain = () => {
    cue(ctx => {
      noise(ctx, 0.09, "lowpass", 520, 0.022);
      tone(ctx, 146, 0.12, 0.026, "triangle", 0.01);
    });
  };

  const matches = (target, selector) => !!(target && target.closest && target.closest(selector));
  document.addEventListener("click", event => {
    if (!event.isTrusted || matches(event.target, "#soundToggle")) return;
    if (matches(event.target, "#enterSite")) {
      playEntry();
      return;
    }
    if (matches(event.target, "#openRiceExplorer, #closeRiceExplorer, [data-rice-filter], [data-rice-id]")) {
      playGrain();
      return;
    }
    if (matches(event.target, "#openAlchemyDossier, #closeAlchemyDossier, [data-alchemy-folder]")) {
      playPaper();
      return;
    }
    if (matches(event.target, "#menuButton, .nav-panel a, .hero-cta, .hero-quick-link, .feature-link, .gallery-controls button")) {
      playTap();
    }
  }, true);

  const watchScrollExpansion = () => {
    if (scrollCueStarted) return;
    const section = document.querySelector("[data-scroll-expand]");
    if (!section || !("IntersectionObserver" in window)) return;
    scrollCueStarted = true;
    const observer = new IntersectionObserver(entries => {
      if (entries[0] && entries[0].isIntersecting) {
        cue(ctx => {
          noise(ctx, 0.28, "lowpass", 260, 0.025);
          tone(ctx, 88, 0.24, 0.018, "sine", 0.03);
        });
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(section);
  };
  document.addEventListener("click", event => {
    if (matches(event.target, "#enterSite")) window.setTimeout(watchScrollExpansion, 1550);
  }, true);

  updateControl();
})();