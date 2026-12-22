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

  // Slow, tonal cue in D minor / F major: fixed chord voicings,
  // a warm string-like bed, and a sparse felt-piano motif. No pitch sweeps.
  const SCORE = [
    { root: 36.71, notes: [73.42, 110.00, 130.81, 174.61, 220.00, 329.63], melody: [440.00, 587.33, 698.46, 659.25, 523.25] },
    { root: 29.14, notes: [58.27, 87.31, 110.00, 146.83, 174.61, 261.63], melody: [440.00, 523.25, 587.33, 523.25, 466.16] },
    { root: 43.65, notes: [87.31, 130.81, 174.61, 220.00, 261.63, 392.00], melody: [523.25, 698.46, 783.99, 698.46, 587.33] },
    { root: 32.70, notes: [65.41, 98.00, 130.81, 164.81, 196.00, 293.66], melody: [493.88, 587.33, 659.25, 587.33, 523.25] }
  ];
  const SCORE_BAR_SECONDS = 15;
  const MELODY_OFFSETS = [0.8, 3.7, 6.6, 9.5, 12.3];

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


  const createChordLayer = (ctx, chord, at) => {
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, at);
    bus.gain.linearRampToValueAtTime(0.44, at + 2.8);
    bus.connect(master);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1050, at);
    filter.Q.value = 0.62;
    filter.connect(bus);

    const nodes = [bus, filter];
    chord.notes.forEach((frequency, index) => {
      const body = ctx.createOscillator();
      const sheen = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      const sheenGain = ctx.createGain();
      body.type = "triangle";
      sheen.type = "sawtooth";
      body.frequency.setValueAtTime(frequency, at);
      sheen.frequency.setValueAtTime(frequency, at);
      bodyGain.gain.setValueAtTime(index < 2 ? 0.075 : index < 4 ? 0.052 : 0.034, at);
      sheenGain.gain.setValueAtTime(index < 3 ? 0.009 : 0.005, at);
      body.connect(bodyGain);
      sheen.connect(sheenGain);
      bodyGain.connect(filter);
      sheenGain.connect(filter);
      body.start(at);
      sheen.start(at);
      nodes.push(body, sheen, bodyGain, sheenGain);
    });

    const cello = ctx.createOscillator();
    const celloGain = ctx.createGain();
    cello.type = "sine";
    cello.frequency.setValueAtTime(chord.root, at);
    celloGain.gain.setValueAtTime(0.105, at);
    cello.connect(celloGain);
    celloGain.connect(bus);
    cello.start(at);
    nodes.push(cello, celloGain);
    return { bus, nodes };
  };

  const disposeLayer = layer => {
    if (!layer) return;
    layer.nodes.forEach(node => {
      if (typeof node.stop === "function") {
        try { node.stop(); } catch (_) {}
      }
      try { node.disconnect(); } catch (_) {}
    });
  };

  const playFeltPianoNote = (ctx, frequency, start, output, duration) => {
    const fundamental = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const body = ctx.createGain();
    const overtone = ctx.createGain();
    fundamental.type = "triangle";
    harmonic.type = "sine";
    fundamental.frequency.setValueAtTime(frequency, start);
    harmonic.frequency.setValueAtTime(frequency * 2, start);

    const length = duration || 2.35;
    body.gain.setValueAtTime(0.0001, start);
    body.gain.exponentialRampToValueAtTime(0.115, start + 0.025);
    body.gain.exponentialRampToValueAtTime(0.0001, start + length);
    overtone.gain.setValueAtTime(0.0001, start);
    overtone.gain.exponentialRampToValueAtTime(0.022, start + 0.018);
    overtone.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(length, 1.35));

    fundamental.connect(body);
    harmonic.connect(overtone);
    body.connect(output);
    overtone.connect(output);
    fundamental.start(start);
    harmonic.start(start);
    fundamental.stop(start + length + 0.04);
    harmonic.stop(start + length + 0.04);
  };

  const createCinematicScore = ctx => {
    const pianoBus = ctx.createGain();
    pianoBus.gain.value = 0.78;
    const pianoFilter = ctx.createBiquadFilter();
    pianoFilter.type = "lowpass";
    pianoFilter.frequency.value = 2450;
    pianoFilter.Q.value = 0.48;
    pianoBus.connect(pianoFilter);
    pianoFilter.connect(master);

    return {
      ctx, pianoBus, pianoFilter, currentLayer: null, layers: [],
      timer: 0, cleanupTimer: 0, step: 0, running: false
    };
  };

  const startCinematicScore = ctx => {
    if (!cinematicScore) cinematicScore = createCinematicScore(ctx);
    const score = cinematicScore;
    if (score.cleanupTimer) window.clearTimeout(score.cleanupTimer);
    score.cleanupTimer = 0;
    if (score.running) return;

    score.layers.forEach(disposeLayer);
    score.layers = [];
    score.currentLayer = null;
    score.running = true;
    const resumeAt = ctx.currentTime;
    score.pianoBus.gain.cancelScheduledValues(resumeAt);
    score.pianoBus.gain.setTargetAtTime(0.78, resumeAt, 0.18);

    const advance = () => {
      if (!enabled || !score.running) return;
      if (ctx.state !== "running") {
        score.timer = window.setTimeout(advance, 1000);
        return;
      }

      const chord = SCORE[score.step % SCORE.length];
      const now = ctx.currentTime;
      const nextLayer = createChordLayer(ctx, chord, now);
      score.layers.push(nextLayer);

      const previousLayer = score.currentLayer;
      if (previousLayer) {
        previousLayer.bus.gain.cancelScheduledValues(now);
        previousLayer.bus.gain.setValueAtTime(previousLayer.bus.gain.value, now);
        previousLayer.bus.gain.linearRampToValueAtTime(0, now + 3.1);
        window.setTimeout(() => {
          disposeLayer(previousLayer);
          score.layers = score.layers.filter(layer => layer !== previousLayer);
        }, 3700);
      }
      score.currentLayer = nextLayer;

      chord.melody.forEach((frequency, index) => {
        playFeltPianoNote(
          ctx, frequency, now + MELODY_OFFSETS[index],
          score.pianoFilter, index === 4 ? 2.65 : 2.25
        );
      });

      score.step += 1;
      score.timer = window.setTimeout(advance, SCORE_BAR_SECONDS * 1000);
    };
    advance();
  };

  const stopCinematicScore = ctx => {
    const score = cinematicScore;
    if (!score || !score.running) return;
    score.running = false;
    if (score.timer) window.clearTimeout(score.timer);
    score.timer = 0;
    const now = ctx.currentTime;
    score.layers.forEach(layer => {
      layer.bus.gain.cancelScheduledValues(now);
      layer.bus.gain.setTargetAtTime(0, now, 0.45);
    });
    score.pianoBus.gain.setTargetAtTime(0, now, 0.35);

    score.cleanupTimer = window.setTimeout(() => {
      if (cinematicScore !== score || score.running) return;
      score.layers.forEach(disposeLayer);
      try { score.pianoFilter.disconnect(); } catch (_) {}
      try { score.pianoBus.disconnect(); } catch (_) {}
      cinematicScore = null;
    }, 3000);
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
      master.gain.setTargetAtTime(.58, audio.currentTime, .08);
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
