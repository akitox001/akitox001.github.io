(() => {
  "use strict";

  const root = document.querySelector("[data-scroll-expand]");
  if (!root) return;

  const track = root.querySelector(".scroll-expand__track");
  const stage = root.querySelector(".scroll-expand__stage");
  const frame = root.querySelector(".scroll-expand__frame");
  const media = root.querySelector(".scroll-expand__media");
  const title = root.querySelector(".scroll-expand__title");
  const overlay = root.querySelector(".scroll-expand__overlay");
  const scrim = root.querySelector(".scroll-expand__scrim");
  const hint = root.querySelector(".scroll-expand__hint");
  const header = document.querySelector(".header");

  if (!track || !stage || !frame || !media) return;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smoothstep = (edge0, edge1, value) => {
    const t = clamp((value - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const config = {
    startWidth: 46,
    startWidthMobile: 60,
    startHeight: 58,
    startRadius: 20,
    endRadius: 0,
    mediaZoom: 1.08,
    scrollDistance: 0.78,
    holdDistance: 0.12,
    smoothing: 0.095,
    overlayScrim: 0.52
  };

  let stageHeight = 0;
  let stickyTop = 0;
  let current = 0;
  let target = 0;
  let raf = 0;
  let running = false;

  const isMobile = () => window.matchMedia("(max-width: 680px)").matches;

  const applyProgress = (progress) => {
    const eased = smoothstep(0, 1, progress);
    const width = (isMobile() ? config.startWidthMobile : config.startWidth) +
      (100 - (isMobile() ? config.startWidthMobile : config.startWidth)) * eased;
    const height = config.startHeight + (100 - config.startHeight) * eased;
    const insetX = Math.max(0, (100 - width) / 2);
    const insetY = Math.max(0, (100 - height) / 2);
    const radius = config.startRadius + (config.endRadius - config.startRadius) * eased;

    frame.style.clipPath = `inset(${insetY}% ${insetX}% ${insetY}% ${insetX}% round ${radius}px)`;
    media.style.transform = `scale(${config.mediaZoom + (1 - config.mediaZoom) * eased})`;

    if (scrim) scrim.style.opacity = String(config.overlayScrim * eased);

    if (title) {
      const fade = smoothstep(.4, .88, progress);
      title.style.opacity = String(1 - fade);
      title.style.transform = `translate3d(0, ${-26 * fade}px, 0) scale(${1 + .045 * fade})`;
    }

    if (hint) {
      const fade = smoothstep(0, .14, progress);
      hint.style.opacity = String(1 - fade);
      hint.style.transform = `translate3d(0, ${8 * fade}px, 0)`;
    }

    if (overlay) {
      const reveal = smoothstep(.68, 1, progress);
      overlay.style.opacity = String(reveal);
      overlay.style.transform = `translate3d(0, ${16 * (1 - reveal)}px, 0)`;
    }
  };

  const measure = () => {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    stickyTop = header ? header.getBoundingClientRect().height : 0;
    stageHeight = Math.max(380, Math.min(640, viewportHeight - stickyTop - 72));

    stage.style.setProperty("--se-sticky-top", `${stickyTop}px`);
    stage.style.height = `${stageHeight}px`;
    stage.style.setProperty("--se-title-size", `${clamp((root.clientWidth || 900) * .075, 22, 76)}px`);

    if (reduceMotionQuery.matches) {
      root.classList.add("is-static");
      track.style.height = `${stageHeight}px`;
      current = target = 1;
      applyProgress(1);
      return;
    }

    root.classList.remove("is-static");
    track.style.height = `${stageHeight * (1 + config.scrollDistance + config.holdDistance)}px`;
    target = readProgress();
    current = target;
    applyProgress(current);
  };

  const readProgress = () => {
    if (reduceMotionQuery.matches || stageHeight <= 0) return 1;
    const top = track.getBoundingClientRect().top;
    const span = stageHeight * config.scrollDistance;
    return clamp((stickyTop - top) / span, 0, 1);
  };

  const tick = () => {
    const factor = 1 - Math.exp(-1 / (60 * config.smoothing));
    current += (target - current) * factor;
    if (Math.abs(target - current) < .00035) {
      current = target;
      running = false;
    }
    applyProgress(current);
    raf = running ? requestAnimationFrame(tick) : 0;
  };

  const kick = () => {
    if (running || reduceMotionQuery.matches) return;
    running = true;
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const onScroll = () => {
    target = readProgress();
    if (reduceMotionQuery.matches) {
      current = target = 1;
      applyProgress(1);
      return;
    }
    kick();
  };

  const onResize = () => {
    measure();
  };

  const onMotionPreferenceChange = () => {
    measure();
  };

  measure();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  if (reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener("change", onMotionPreferenceChange);
  }

  let resizeObserver;
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(root);
  }

  window.addEventListener("pagehide", () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
  });
  window.addEventListener("pageshow", onResize);
})();
