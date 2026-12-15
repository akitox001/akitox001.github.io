(() => {
  "use strict";

  const root = document.getElementById("coverGate");
  const trigger = document.getElementById("enterSite");
  const shell = document.getElementById("siteShell");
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

  const enter = () => {
    if (opened) return;
    opened = true;

    shell.inert = false;
    shell.removeAttribute("aria-hidden");
    document.documentElement.classList.remove("cover-locked");
    document.documentElement.classList.add("cover-open");
    root.classList.add("is-leaving");

    if (reducedMotion.matches) {
      finish();
    } else {
      root.addEventListener("transitionend", event => {
        if (event.target === root) finish();
      }, { once: true });
      window.setTimeout(finish, 1200);
    }

    const home = document.getElementById("home");
    if (home) {
      home.setAttribute("tabindex", "-1");
      window.requestAnimationFrame(() => home.focus({ preventScroll: true }));
    }
  };

  trigger.addEventListener("click", enter);
})();
