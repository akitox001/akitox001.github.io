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

  music.volume = 0.46;
  music.loop = true;
  music.preload = "none";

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

  const stopMusic = () => {
    enabled = false;
    music.pause();
    try { music.currentTime = 0; } catch (_) {}
    updateControl();
    if (effectsBus && effectsContext) {
      effectsBus.gain.cancelScheduledValues(effectsContext.currentTime);
      effectsBus.gain.setTargetAtTime(0, effectsContext.currentTime, 0.08);
    }
  };

  const startMusic = () => {
    enabled = true;
    updateControl();
    music.volume = 0.46;
    const playback = music.play();
    if (playback && typeof playback.catch === "function") {
      playback.catch(error => {
        console.warn("AKITO background score could not start:", error);
        enabled = false;
        updateControl(true);
      });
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
    enabled = true;
    updateControl();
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
      effectsBus.gain.value = 0.24;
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