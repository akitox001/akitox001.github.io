(() => {
  "use strict";

  const toggle = document.getElementById("soundToggle");
  if (!toggle) return;

  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  const STORAGE_KEY = "akito-site-sound-enabled";
  let enabled = false;
  let audio = null;
  let master = null;
  let noiseBuffer = null;
  let scrollCueStarted = false;
  let cinematicScore = null;
  const SCORE_CHORDS = [
    [73.42, 110.00, 146.83, 174.61, 220.00, 293.66, 329.63],
    [58.27, 87.31, 116.54, 146.83, 174.61, 220.00, 261.63],
    [87.31, 130.81, 174.61, 220.00, 261.63, 329.63, 392.00],
    [65.41, 98.00, 130.81, 164.81, 196.00, 246.94, 293.66]
  ];
  const SCORE_BASS = [36.71, 29.14, 43.65, 32.70];

  try { enabled = window.localStorage.getItem(STORAGE_KEY) === "1"; } catch (_) {}

  const updateControl = () => {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Turn off background music and interface sounds" : "Turn on background music and interface sounds");
    toggle.title = enabled ? "Background music on — click to mute" : "Background music off — click to play";
    const label = toggle.querySelector(".sound-toggle__label");
    if (label) label.textContent = enabled ? "MUSIC ON" : "MUSIC OFF";
  };

  const initAudio = () => {
    if (!AudioCtor) return null;
    if (audio) return audio;
    try {
      audio = new AudioCtor();
      master = audio.createGain();
      master.gain.value = enabled ? 0.76 : 0;
      master.connect(audio.destination);
      const length = Math.max(1, Math.floor(audio.sampleRate * 2.2));
      noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.18 + white * 0.82;
        data[i] = last;
      }
      return audio;
    } catch (_) {
      audio = null;
      master = null;
      noiseBuffer = null;
      return null;
    }
  };

  const withAudio = (callback) => {
    if (!enabled) return;
    const ctx = initAudio();
    if (!ctx) return;
    const run = () => {
      if (!enabled) return;
      // Existing cues always run independently of the background score.
      try { callback(ctx); } catch (error) { console.warn("AKITO sound cue failed:", error); }
      if (!cinematicScore || !cinematicScore.running) {
        try { startCinematicScore(ctx); } catch (error) { console.warn("AKITO ambient score failed:", error); }
      }
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run).catch(error => console.warn("AKITO audio resume failed:", error));
  };

  const panNode = (ctx, pan) => {
    if (typeof ctx.createStereoPanner !== "function") return master;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan || 0;
    panner.connect(master);
    return panner;
  };

  const tone = (ctx, frequency, endFrequency, duration, level, type, delay, pan) => {
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(Math.max(28, frequency), start);
    if (endFrequency && endFrequency !== frequency) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + Math.min(.014, duration * .18));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(panNode(ctx, pan));
    osc.start(start);
    osc.stop(start + duration + .025);
  };

  const noise = (ctx, duration, filterType, startHz, endHz, level, delay, pan, q) => {
    if (!noiseBuffer) return;
    const start = ctx.currentTime + (delay || 0);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = noiseBuffer;
    filter.type = filterType || "lowpass";
    filter.frequency.setValueAtTime(Math.max(40, startHz), start);
    if (endHz && endHz !== startHz) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), start + duration);
    }
    filter.Q.value = q || .7;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, level), start + Math.min(.018, duration * .22));
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(panNode(ctx, pan));
    source.start(start);
    source.stop(start + duration + .035);
  };

  const playEnable = () => withAudio(ctx => {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(.76, ctx.currentTime, .06);
    tone(ctx, 523.25, 659.25, .24, .12, "sine", 0, -.08);
    tone(ctx, 783.99, 987.77, .32, .075, "sine", .08, .08);
    tone(ctx, 1046.5, 1046.5, .48, .035, "sine", .16, 0);
    startCinematicScore(ctx);
  });

  const playThunder = () => withAudio(ctx => {
    // A crisp electrical snap above a warm, cinematic low-frequency roll.
    noise(ctx, .12, "highpass", 3400, 1250, .105, 0, -.08, .7);
    noise(ctx, .95, "lowpass", 260, 58, .13, .045, .08, .8);
    noise(ctx, .48, "bandpass", 920, 210, .055, .12, .12, 1.1);
    tone(ctx, 62, 34, 1.05, .11, "triangle", .035, -.04);
    tone(ctx, 1080, 420, .075, .032, "sawtooth", .11, -.12);
    tone(ctx, 760, 260, .09, .025, "sawtooth", .43, .12);
  });

  const playTap = () => withAudio(ctx => {
    tone(ctx, 640, 485, .055, .035, "sine", 0, 0);
    noise(ctx, .045, "highpass", 2400, 1450, .018, 0, .02, .8);
  });

  const playTheme = name => withAudio(ctx => {
    const themes = {
      ember:  {notes:[174,261], type:"triangle", end:0.88, pan:-.08},
      aurora: {notes:[622,932], type:"sine", end:1.08, pan:-.22},
      plasma: {notes:[880,1320],type:"sawtooth",end:.7,pan:.2},
      nebula: {notes:[392,587], type:"sine", end:1.02, pan:.08},
      frost:  {notes:[1175,1568],type:"sine",end:1.01,pan:-.12},
      solar:  {notes:[523,784], type:"triangle",end:.92,pan:.1},
      eclipse:{notes:[82,123], type:"sine", end:.86, pan:0},
      abyss:  {notes:[247,370], type:"sine", end:.9, pan:.18}
    };
    const theme = themes[name] || themes.ember;
    tone(ctx, theme.notes[0], theme.notes[0] * theme.end, .2, .045, theme.type, 0, theme.pan);
    tone(ctx, theme.notes[1], theme.notes[1] * 1.01, .28, .027, "sine", .075, -theme.pan);
  });

  const playPulse = () => withAudio(ctx => {
    noise(ctx, .075, "highpass", 2200, 1050, .035, 0, 0, .8);
    tone(ctx, 104, 52, .24, .075, "triangle", .015, 0);
  });

  const playOrbit = () => withAudio(ctx => {
    tone(ctx, 540, 760, .22, .04, "sine", 0, -.13);
    tone(ctx, 810, 690, .28, .022, "sine", .07, .13);
  });

  const playGrain = () => withAudio(ctx => {
    noise(ctx, .075, "lowpass", 650, 210, .045, 0, -.04, .9);
    tone(ctx, 146, 112, .13, .055, "triangle", .01, .04);
  });

  const playPaper = () => withAudio(ctx => {
    noise(ctx, .17, "bandpass", 1750, 840, .035, 0, .08, .7);
    tone(ctx, 510, 390, .1, .024, "sine", .025, -.06);
  });

  const playWhoosh = () => withAudio(ctx => {
    noise(ctx, .48, "lowpass", 280, 1900, .055, 0, 0, .45);
    tone(ctx, 90, 145, .32, .025, "sine", .04, 0);
  });

  const createCinematicScore = ctx => {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1050;
    filter.Q.value = 0.55;
    filter.connect(bus);

    // Seven sustained chord tones, gently doubled and detuned for width.
    const voices = SCORE_CHORDS[0].map((frequency, index) => {
      const left = ctx.createOscillator();
      const right = ctx.createOscillator();
      const leftGain = ctx.createGain();
      const rightGain = ctx.createGain();
      const leftPan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
      const rightPan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;

      left.type = "triangle";
      right.type = "sine";
      left.frequency.value = frequency;
      right.frequency.value = frequency;
      left.detune.value = -3.8;
      right.detune.value = 3.8;
      leftGain.gain.value = index < 3 ? 0.060 : 0.043;
      rightGain.gain.value = index < 3 ? 0.052 : 0.038;

      left.connect(leftGain);
      right.connect(rightGain);
      if (leftPan && rightPan) {
        leftPan.pan.value = -0.24;
        rightPan.pan.value = 0.24;
        leftGain.connect(leftPan);
        rightGain.connect(rightPan);
        leftPan.connect(filter);
        rightPan.connect(filter);
      } else {
        leftGain.connect(filter);
        rightGain.connect(filter);
      }
      left.start();
      right.start();
      return { left, right, leftGain, rightGain, leftPan, rightPan };
    });

    // Soft continuous low register; no beat, no repeated attack.
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = "sine";
    bass.frequency.value = SCORE_BASS[0];
    bassGain.gain.value = 0.065;
    bass.connect(bassGain);
    bassGain.connect(bus);
    bass.start();

    // Gentle filter breathing creates movement without extra note events.
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.025;
    lfoDepth.gain.value = 115;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();

    return { ctx, bus, filter, voices, bass, bassGain, lfo, lfoDepth, timer: 0, cleanupTimer: 0, step: 0, running: false };
  };

  const startCinematicScore = ctx => {
    if (!cinematicScore) cinematicScore = createCinematicScore(ctx);
    const score = cinematicScore;
    if (score.cleanupTimer) window.clearTimeout(score.cleanupTimer);
    score.cleanupTimer = 0;
    if (score.running) return;

    score.running = true;
    score.bus.gain.cancelScheduledValues(ctx.currentTime);
    score.bus.gain.setTargetAtTime(0.92, ctx.currentTime, 2.4);

    const advance = () => {
      if (!enabled || !score.running) return;
      if (ctx.state !== "running") {
        score.timer = window.setTimeout(advance, 1000);
        return;
      }
      const index = score.step % SCORE_CHORDS.length;
      const chord = SCORE_CHORDS[index];
      const now = ctx.currentTime;
      score.voices.forEach((voice, i) => {
        voice.left.frequency.setTargetAtTime(chord[i], now, 6.5);
        voice.right.frequency.setTargetAtTime(chord[i], now, 6.5);
      });
      score.bass.frequency.setTargetAtTime(SCORE_BASS[index], now, 7.0);
      score.filter.frequency.setTargetAtTime(900 + index * 90, now, 6.0);
      score.step += 1;
      score.timer = window.setTimeout(advance, 22000);
    };
    advance();
  };

  const stopCinematicScore = ctx => {
    const score = cinematicScore;
    if (!score || !score.running) return;
    score.running = false;
    if (score.timer) window.clearTimeout(score.timer);
    score.timer = 0;
    score.bus.gain.cancelScheduledValues(ctx.currentTime);
    score.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.7);

    score.cleanupTimer = window.setTimeout(() => {
      if (cinematicScore !== score || score.running) return;
      const dispose = node => {
        try { node.stop(); } catch (_) {}
        try { node.disconnect(); } catch (_) {}
      };
      score.voices.forEach(voice => {
        dispose(voice.left);
        dispose(voice.right);
        voice.leftGain.disconnect();
        voice.rightGain.disconnect();
        if (voice.leftPan) voice.leftPan.disconnect();
        if (voice.rightPan) voice.rightPan.disconnect();
      });
      dispose(score.bass);
      score.bassGain.disconnect();
      dispose(score.lfo);
      score.lfoDepth.disconnect();
      score.filter.disconnect();
      score.bus.disconnect();
      cinematicScore = null;
    }, 3600);
  };

  const matches = (target, selector) => !!(target && target.closest && target.closest(selector));

  document.addEventListener("click", event => {
    if (!event.isTrusted) return;
    const target = event.target;
    if (matches(target, "#soundToggle")) return;
    if (matches(target, "#enterSite")) {
      playThunder();
      return;
    }
    const preset = target.closest && target.closest("[data-crystal-preset]");
    if (preset) {
      playTheme(preset.dataset.crystalPreset);
      return;
    }
    if (matches(target, "#crystalFieldCanvas")) {
      playPulse();
      return;
    }
    if (matches(target, "[data-orbit-item]")) {
      playOrbit();
      return;
    }
    if (matches(target, "#openRiceExplorer, #closeRiceExplorer, [data-rice-filter], [data-rice-id]")) {
      playGrain();
      return;
    }
    if (matches(target, "#openAlchemyDossier, #closeAlchemyDossier, [data-alchemy-folder]")) {
      playPaper();
      return;
    }
    if (matches(target, "#menuButton, .nav-panel a, .hero-cta, .hero-quick-link, .feature-link, .gallery-controls button")) {
      playTap();
    }
  }, true);

  const watchScrollExpansion = () => {
    if (scrollCueStarted) return;
    const section = document.querySelector("[data-scroll-expand]");
    if (!section || !("IntersectionObserver" in window)) return;
    scrollCueStarted = true;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (entry && entry.isIntersecting) {
        playWhoosh();
        observer.disconnect();
      }
    }, {threshold:.2});
    observer.observe(section);
  };

  document.addEventListener("click", event => {
    if (matches(event.target, "#enterSite")) window.setTimeout(watchScrollExpansion, 1550);
  }, true);

  const startBackgroundMusic = () => {
    const ctx = initAudio();
    if (!ctx) {
      toggle.disabled = true;
      const label = toggle.querySelector(".sound-toggle__label");
      if (label) label.textContent = "AUDIO UNAVAILABLE";
      return;
    }

    const begin = () => {
      if (!enabled || !audio || !master) return;
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(.76, audio.currentTime, .08);
      // The score has no beat: it is a slowly evolving, continuous ambient bed.
      startCinematicScore(audio);
      tone(audio, 523.25, 659.25, .24, .12, "sine", 0, -.08);
      tone(audio, 783.99, 987.77, .32, .075, "sine", .08, .08);
      tone(audio, 1046.5, 1046.5, .48, .035, "sine", .16, 0);
    };

    if (ctx.state === "running") begin();
    else ctx.resume().then(begin).catch(error => {
      console.warn("AKITO background music could not start:", error);
      enabled = false;
      try { window.localStorage.setItem(STORAGE_KEY, "0"); } catch (_) {}
      updateControl();
    });
  };

  // Browsers require a user gesture before resuming audio. A remembered ON
  // preference is restored on the visitor's first interaction with the page.
  const resumeRememberedMusic = () => {
    if (enabled && (!audio || audio.state !== "running")) startBackgroundMusic();
  };
  document.addEventListener("pointerdown", resumeRememberedMusic, { passive: true });
  document.addEventListener("keydown", resumeRememberedMusic);

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0"); } catch (_) {}
    updateControl();

    if (enabled) {
      startBackgroundMusic();
    } else if (audio && master) {
      stopCinematicScore(audio);
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(0, audio.currentTime, .08);
    }
  });


  // Keep the ambient score present while the portfolio is visible, but do not
  // continue spending audio resources in a background tab.
  document.addEventListener("visibilitychange", () => {
    if (!audio || !enabled) return;
    if (document.hidden) {
      if (audio.state === "running") audio.suspend().catch(() => {});
      return;
    }
    if (audio.state === "suspended") {
      audio.resume().then(() => {
        if (enabled && (!cinematicScore || !cinematicScore.running)) {
          startCinematicScore(audio);
        }
      }).catch(() => {});
    }
  });

  if (!AudioCtor) {
    toggle.disabled = true;
    toggle.setAttribute("aria-label", "Sound effects are not supported in this browser");
    const label = toggle.querySelector(".sound-toggle__label");
    if (label) label.textContent = "NO AUDIO";
  }
  updateControl();
})();
