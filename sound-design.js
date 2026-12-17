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
    [73.42, 146.83, 220.00, 261.63, 329.63],   // Dm add9
    [116.54, 174.61, 220.00, 261.63, 349.23],  // Bb maj9 colour
    [87.31, 130.81, 174.61, 220.00, 261.63],   // F maj9 colour
    [130.81, 196.00, 246.94, 293.66, 329.63]   // C add9
  ];
  const SCORE_LEVELS = [0.052, 0.040, 0.031, 0.024, 0.016];
  const SCORE_MOTIF = [587.33, 523.25, 440.00, 493.88];

  try { enabled = window.localStorage.getItem(STORAGE_KEY) === "1"; } catch (_) {}

  const updateControl = () => {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Turn off sound effects" : "Turn on sound effects");
    toggle.title = enabled ? "Sound effects on" : "Sound effects off";
    const label = toggle.querySelector(".sound-toggle__label");
    if (label) label.textContent = enabled ? "SOUND ON" : "SOUND OFF";
  };

  const initAudio = () => {
    if (!AudioCtor) return null;
    if (audio) return audio;
    try {
      audio = new AudioCtor();
      master = audio.createGain();
      master.gain.value = enabled ? 0.52 : 0;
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
      // A saved SOUND ON preference still waits for the visitor's first gesture.
      if (!cinematicScore || !cinematicScore.running) startCinematicScore(ctx);
      callback(ctx);
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run).catch(() => {});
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
    master.gain.setTargetAtTime(.52, ctx.currentTime, .035);
    tone(ctx, 620, 780, .11, .045, "sine", 0, 0);
    tone(ctx, 880, 1040, .14, .025, "sine", .065, .08);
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
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.55;

    const bus = ctx.createGain();
    bus.gain.value = 0;
    filter.connect(bus);
    bus.connect(master);

    const voices = SCORE_LEVELS.map((level, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = index === 0 || index === 3 ? "triangle" : "sine";
      oscillator.frequency.value = SCORE_CHORDS[0][index];
      oscillator.detune.value = [-2.5, 1.5, -1, 2, -1.5][index];
      gain.gain.value = level;
      oscillator.connect(gain);
      gain.connect(filter);
      oscillator.start();
      return { oscillator, gain };
    });

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.047;
    lfoDepth.gain.value = 0;
    lfo.connect(lfoDepth);
    lfoDepth.connect(bus.gain);
    lfo.start();

    return { ctx, filter, bus, voices, lfo, lfoDepth, timer: 0, cleanupTimer: 0, step: 0, running: false };
  };

  const startCinematicScore = ctx => {
    if (!cinematicScore) cinematicScore = createCinematicScore(ctx);
    const score = cinematicScore;
    if (score.running) return;
    score.running = true;
    score.bus.gain.cancelScheduledValues(ctx.currentTime);
    score.bus.gain.setTargetAtTime(0.31, ctx.currentTime, 2.8);
    score.lfoDepth.gain.setTargetAtTime(0.018, ctx.currentTime, 3.5);

    const advance = () => {
      if (!enabled || !score.running || ctx.state !== "running") return;
      const chordIndex = score.step % SCORE_CHORDS.length;
      const chord = SCORE_CHORDS[chordIndex];
      score.voices.forEach((voice, index) => {
        voice.oscillator.frequency.setTargetAtTime(chord[index], ctx.currentTime, 3.8);
      });

      // A single distant, bell-like note marks each slow harmonic change.
      if (score.step > 0) {
        tone(ctx, SCORE_MOTIF[chordIndex], SCORE_MOTIF[chordIndex] * 0.985,
          2.1, 0.010, "sine", 0.45, chordIndex % 2 ? 0.11 : -0.11);
      }
      score.step += 1;
      score.timer = window.setTimeout(advance, 17000);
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
    score.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.22);
    score.lfoDepth.gain.setTargetAtTime(0, ctx.currentTime, 0.12);

    // Dispose the sustained voices after the fade; restart can rebuild them.
    score.cleanupTimer = window.setTimeout(() => {
      if (cinematicScore !== score || score.running) return;
      score.voices.forEach(voice => {
        try { voice.oscillator.stop(); } catch (_) {}
        voice.oscillator.disconnect();
        voice.gain.disconnect();
      });
      try { score.lfo.stop(); } catch (_) {}
      score.lfo.disconnect();
      score.lfoDepth.disconnect();
      score.filter.disconnect();
      score.bus.disconnect();
      cinematicScore = null;
    }, 1400);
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

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0"); } catch (_) {}
    updateControl();
    if (enabled) {
      const ctx = initAudio();
      if (ctx && ctx.state === "suspended") ctx.resume().then(playEnable).catch(() => {});
      else playEnable();
    } else if (audio && master) {
      stopCinematicScore(audio);
      master.gain.setTargetAtTime(0, audio.currentTime, .025);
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
