(() => {
  "use strict";
  const openButton = document.getElementById("nanoMyoOpen");
  const closeButton = document.getElementById("nanoMyoClose");
  const screen = document.getElementById("nanoMyoScreen");
  const frame = document.getElementById("nanoMyoFrame");
  const siteShell = document.querySelector(".site-shell");
  if (!openButton || !closeButton || !screen || !frame) return;
  let returnFocus = null, priorOverflow = "", priorInert = false, priorAriaHidden = null;
  function openWorkspace() {
    if (!screen.hidden) return;
    returnFocus = document.activeElement;
    priorOverflow = document.body.style.overflow;
    if (siteShell) {
      priorInert = siteShell.inert;
      priorAriaHidden = siteShell.getAttribute("aria-hidden");
      siteShell.inert = true;
      siteShell.setAttribute("aria-hidden", "true");
    }
    document.body.classList.add("nano-myo-is-open");
    document.body.style.overflow = "hidden";
    screen.hidden = false;
    if (!frame.getAttribute("src")) frame.setAttribute("src", frame.dataset.src || "nano-myo.html");
    closeButton.focus();
  }
  function closeWorkspace() {
    if (screen.hidden) return;
    screen.hidden = true;
    document.body.classList.remove("nano-myo-is-open");
    document.body.style.overflow = priorOverflow;
    if (siteShell) {
      siteShell.inert = priorInert;
      if (priorAriaHidden === null) siteShell.removeAttribute("aria-hidden");
      else siteShell.setAttribute("aria-hidden", priorAriaHidden);
    }
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
  }
  function handleEscape(event) {
    if (event.key === "Escape" && !screen.hidden) {
      event.preventDefault();
      closeWorkspace();
    }
  }
  openButton.addEventListener("click", openWorkspace);
  closeButton.addEventListener("click", closeWorkspace);
  document.addEventListener("keydown", handleEscape);
  frame.addEventListener("load", () => {
    try { frame.contentDocument.addEventListener("keydown", handleEscape); }
    catch (_) { /* The separate-page link remains available as a fallback. */ }
  });
})();