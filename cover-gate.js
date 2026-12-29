(() => {
  "use strict";

  const root = document.getElementById("coverGate");
  const trigger = document.getElementById("enterSite");
  const skip = document.getElementById("skipIntro");
  const shell = document.getElementById("siteShell");
  const label = document.getElementById("coverEnterLabel");
  if (!root || !trigger || !shell) {
    document.documentElement.classList.remove("cover-locked");
    if (shell) {
      shell.inert = false;
      shell.removeAttribute("aria-hidden");
    }
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let opened = false;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    root.hidden = true;
    root.inert = true;
    root.setAttribute("aria-hidden", "true");
  };

  const revealSite = () => {
    shell.inert = false;
    shell.removeAttribute("aria-hidden");
    document.documentElement.classList.remove("cover-locked");
    document.documentElement.classList.add("cover-open");
    root.classList.add("is-leaving");

    if (reducedMotion.matches) {
      finish();
    } else {
      root.addEventListener("transitionend", event => {
        if (event.target === root && event.propertyName === "opacity") finish();
      }, { once: true });
      window.setTimeout(finish, 1200);
    }

    const home = document.getElementById("home");
    if (home) {
      home.setAttribute("tabindex", "-1");
      window.requestAnimationFrame(() => home.focus({ preventScroll: true }));
    }
  };

  const enter = (skipAnimation = false) => {
    if (opened) return;
    opened = true;
    trigger.disabled = true;
    if (skip) skip.disabled = true;

    if (skipAnimation || reducedMotion.matches) {
      revealSite();
      return;
    }

    root.classList.add("is-charging");
    if (label) {
      const message = label.querySelector("span");
      if (message) message.textContent = "IGNITION / RELEASE";
    }

    // Keep the entry animation deliberate without holding the portfolio behind the cover for too long.
    window.setTimeout(revealSite, 820);
  };

  trigger.addEventListener("click", enter);
  if (skip) skip.addEventListener("click", () => enter(true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !opened) {
      event.preventDefault();
      enter(true);
    }
  });
})();
