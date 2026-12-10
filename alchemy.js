(() => {
  "use strict";
  const dialog = document.getElementById("alchemyDossier");
  const opener = document.getElementById("openAlchemyDossier");
  const closer = document.getElementById("closeAlchemyDossier");
  if (!dialog || !opener) return;

  const tabs = [...dialog.querySelectorAll("[data-alchemy-folder]")];
  const pages = [...dialog.querySelectorAll('[role="tabpanel"]')];
  let returnFocus = opener;

  const selectTab = (tab, moveFocus = false) => {
    tabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });
    pages.forEach(page => { page.hidden = page.id !== tab.getAttribute("aria-controls"); });
    const scrollArea = dialog.querySelector(".dossier-pages");
    if (scrollArea) scrollArea.scrollTop = 0;
    if (moveFocus) tab.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", event => {
      let next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[next], true);
    });
  });

  opener.addEventListener("click", () => {
    returnFocus = document.activeElement || opener;
    if (!dialog.open) dialog.showModal();
    const active = tabs.find(tab => tab.getAttribute("aria-selected") === "true") || tabs[0];
    if (active) active.focus();
  });

  const close = () => { if (dialog.open) dialog.close(); };
  if (closer) closer.addEventListener("click", close);
  dialog.addEventListener("click", event => { if (event.target === dialog) close(); });
  dialog.addEventListener("close", () => {
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
  });
})();