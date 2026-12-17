(() => {
  "use strict";

  const toggle = document.getElementById("soundToggle");
  if (!toggle) return;

  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  const STORAGE_KEY = "akito-site-sound-enabled";
  let enabled = false;
  let audio = null;
  let master = null;
  let sfxBus = null;
  let noiseBuffer = null;
  let scrollCueStarted = false;
  let cinematicScore = null;
  const SCORE_CHORDS = [
    [73.42, 110.00, 146.83, 174.61, 220.00, 329.63],   // Dm add9
    [58.27, 87.31, 116.54, 146.83, 174.61, 220.00],    // Bb maj7
    [87.31, 130.81, 174.61, 220.00, 261.63, 392.00],   // F add9
    [65.41, 98.00, 130.81, 164.81, 196.00, 293.66]     // C add9
  ];
  const SCORE_BASS = [36.71, 29.14, 43.65, 32.70];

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

      // Keep interface accents in a separate, deliberately restrained mix.
      sfxBus = audio.createGain();
      sfxBus.gain.value = 0.18;
      sfxBus.connect(master);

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
      sfxBus = null;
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
    if (typeof ctx.createStereoPanner !== "function") return sfxBus || master;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan || 0;
    panner.connect(sfxBus || master);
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
    master.gain.setTargetAtTime(.52, ctx.currentTime, .12);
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
    // A quiet, rounded low-mid tactile cue; no sharp high-frequency click.
    tone(ctx, 190, 145, .12, .010, "sine", 0, 0);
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
    tone(ctx, theme.notes[0], theme.notes[0] * theme.end, .42, .014, "sine", 0, theme.pan);
    tone(ctx, theme.notes[1], theme.notes[1] * 1.01, .55, .009, "sine", .08, -theme.pan);
  });

  const playPulse = () => withAudio(ctx => {
    noise(ctx, .075, "highpass", 2200, 1050, .012, 0, 0, .8);
    tone(ctx, 104, 52, .24, .028, "sine", .015, 0);
  });

  const playOrbit = () => withAudio(ctx => {
    tone(ctx, 540, 760, .34, .012, "sine", 0, -.13);
    tone(ctx, 810, 690, .42, .008, "sine", .07, .13);
  });

  const playGrain = () => withAudio(ctx => {
    noise(ctx, .075, "lowpass", 650, 210, .018, 0, -.04, .9);
    tone(ctx, 146, 112, .18, .018, "sine", .01, .04);
  });

  const playPaper = () => withAudio(ctx => {
    noise(ctx, .17, "bandpass", 1750, 840, .014, 0, .08, .7);
    tone(ctx, 510, 390, .18, .009, "sine", .025, -.06);
  });

  const playWhoosh = () => withAudio(ctx => {
    noise(ctx, .48, "lowpass", 280, 1900, .055, 0, 0, .45);
    tone(ctx, 90, 145, .32, .025, "sine", .04, 0);
  });

  const createCinematicScore = ctx => {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);

    // Wide, soft pad voices: two gently detuned oscillators for each chord tone.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 920;
    padFilter.Q.value = 0.48;

    const dry = ctx.createGain();
    dry.gain.value = 0.78;
    padFilter.connect(dry);
    dry.connect(bus);

    // A long, quiet delay gives the sustained harmony a cinematic tail.
    const delay = ctx.createDelay(3.5);
    delay.delayTime.value = 1.72;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 1250;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.19;
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    padFilter.connect(delay);
    delay.connect(wet);
    wet.connect(bus);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);

    const voices = SCORE_CHORDS[0].map((frequency, index) => {
      const left = ctx.createOscillator();
      const right = ctx.createOscillator();
      const leftGain = ctx.createGain();
      const rightGain = ctx.createGain();
      const panLeft = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
      const panRight = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;

      left.type = "triangle";
      right.type = "sine";
      left.frequency.value = frequency;
      right.frequency.value = frequency;
      left.detune.value = -4.2 + index * 0.35;
      right.detune.value = 4.0 - index * 0.25;
      leftGain.gain.value = 0.030;
      rightGain.gain.value = 0.025;

      left.connect(leftGain);
      right.connect(rightGain);
      if (panLeft && panRight) {
        panLeft.pan.value = -0.22;
        panRight.pan.value = 0.22;
        leftGain.connect(panLeft);
        rightGain.connect(panRight);
        panLeft.connect(padFilter);
        panRight.connect(padFilter);
      } else {
        leftGain.connect(padFilter);
        rightGain.connect(padFilter);
      }
      left.start();
      right.start();
      return { left, right, leftGain, rightGain };
    });

    // The bass is a continuous floor, not a beat or a percussive thump.
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    const bassFilter = ctx.createBiquadFilter();
    bass.type = "sine";
    bass.frequency.value = SCORE_BASS[0];
    bassGain.gain.value = 0.075;
    bassFilter.type = "lowpass";
    bassFilter.frequency.value = 150;
    bass.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(bus);
    bass.start();

    // Filtered noise adds a very quiet atmospheric air layer.
    const air = ctx.createBufferSource();
    const airFilter = ctx.createBiquadFilter();
    const airGain = ctx.createGain();
    air.buffer = noiseBuffer;
    air.loop = true;
    airFilter.type = "lowpass";
    airFilter.frequency.value = 720;
    airFilter.Q.value = 0.35;
    airGain.gain.value = 0.0038;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(bus);
    air.start();

    // Slow modulation makes the pads breathe instead of sounding static.
    const filterLfo = ctx.createOscillator();
    const filterDepth = ctx.createGain();
    filterLfo.type = "sine";
    filterLfo.frequency.value = 0.035;
    filterDepth.gain.value = 210;
    filterLfo.connect(filterDepth);
    filterDepth.connect(padFilter.frequency);
    filterLfo.start();

    const airLfo = ctx.createOscillator();
    const airDepth = ctx.createGain();
    airLfo.type = "sine";
    airLfo.frequency.value = 0.061;
    airDepth.gain.value = 0.0015;
    airLfo.connect(airDepth);
    airDepth.connect(airGain.gain);
    airLfo.start();

    return {
      ctx, bus, padFilter, voices, bass, bassGain, bassFilter,
      air, airFilter, airGain, filterLfo, filterDepth, airLfo, airDepth,
      delay, damp, feedback, wet, dry,
      timer: 0, cleanupTimer: 0, step: 0, running: false
    };
  };

  const startCinematicScore = ctx => {
    if (!cinematicScore) cinematicScore = createCinematicScore(ctx);
    const score = cinematicScore;
    if (score.cleanupTimer) window.clearTimeout(score.cleanupTimer);
    score.cleanupTimer = 0;
    if (score.running) return;

    score.running = true;
    score.bus.gain.cancelScheduledValues(ctx.currentTime);
    score.bus.gain.setTargetAtTime(0.82, ctx.currentTime, 4.2);

    const advance = () => {
      if (!enabled || !score.running || ctx.state !== "running") return;
      const chordIndex = score.step % SCORE_CHORDS.length;
      const chord = SCORE_CHORDS[chordIndex];
      const now = ctx.currentTime;

      score.voices.forEach((voice, index) => {
        voice.left.frequency.setTargetAtTime(chord[index], now, 5.4);
        voice.right.frequency.setTargetAtTime(chord[index], now, 5.4);
      });
      score.bass.frequency.setTargetAtTime(SCORE_BASS[chordIndex], now, 5.8);

      // A slow filter swell marks the change without adding a pluck or beat.
      score.padFilter.frequency.cancelScheduledValues(now);
      score.padFilter.frequency.setTargetAtTime(760 + chordIndex * 48, now, 4.8);

      score.step += 1;
      score.timer = window.setTimeout(advance, 19000);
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
    score.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.48);

    score.cleanupTimer = window.setTimeout(() => {
      if (cinematicScore !== score || score.running) return;
      const stop = node => {
        try { node.stop(); } catch (_) {}
        try { node.disconnect(); } catch (_) {}
      };
      score.voices.forEach(voice => {
        stop(voice.left); stop(voice.right);
        voice.leftGain.disconnect(); voice.rightGain.disconnect();
      });
      stop(score.bass);
      score.bassGain.disconnect(); score.bassFilter.disconnect();
      stop(score.air);
      score.airFilter.disconnect(); score.airGain.disconnect();
      stop(score.filterLfo); stop(score.airLfo);
      score.filterDepth.disconnect(); score.airDepth.disconnect();
      score.padFilter.disconnect();
      score.delay.disconnect(); score.damp.disconnect();
      score.feedback.disconnect(); score.wet.disconnect();
      score.dry.disconnect(); score.bus.disconnect();
      cinematicScore = null;
    }, 2600);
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
