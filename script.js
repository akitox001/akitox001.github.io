(() => {
  const menuButton = document.getElementById("menuButton");
  const navPanel = document.getElementById("navPanel");

  if (menuButton && navPanel) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      navPanel.classList.remove("open");
    };

    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
      navPanel.classList.toggle("open", !open);
    });

    navPanel.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu();
    });
    document.addEventListener("click", event => {
      if (!navPanel.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 680) closeMenu();
    });
  }

  const gallery = document.getElementById("gallery");
  const previous = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");

  if (gallery && previous && next) {
    const item = gallery.querySelector(".gallery-item");
    const step = () => item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(gallery).columnGap || 12) : gallery.clientWidth * .8;
    const updateButtons = () => {
      previous.disabled = gallery.scrollLeft <= 2;
      next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 3;
    };
    previous.addEventListener("click", () => gallery.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => gallery.scrollBy({ left: step(), behavior: "smooth" }));
    gallery.addEventListener("scroll", updateButtons, { passive: true });
    window.addEventListener("resize", updateButtons);
    updateButtons();
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const progress = () => {
    const root = document.documentElement;
    const max = root.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    root.style.setProperty("--scroll-progress", value.toFixed(4));
  };
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(() => {
        progress();
        scrollQueued = false;
      });
    }
  }, { passive: true });
  progress();

  const hero = document.querySelector(".hero-image");
  if (hero && window.matchMedia("(pointer:fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const image = hero.querySelector("img");
    hero.addEventListener("pointermove", event => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      image.style.setProperty("--parallax-x", (x * -10).toFixed(1) + "px");
      image.style.setProperty("--parallax-y", (y * -8).toFixed(1) + "px");
    }, { passive: true });
    hero.addEventListener("pointerleave", () => {
      image.style.setProperty("--parallax-x", "0px");
      image.style.setProperty("--parallax-y", "0px");
    });
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = document.querySelectorAll(
    ".section-topline, .about-heading, .about-copy, .gallery-item, .grain-copy, .grain-photo, .research-title, .research-copy, .method-words div, .contact-main"
  );

  if (!reduceMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          activeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -45px 0px" });

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal");
      if (index % 3 === 1) element.style.transitionDelay = "90ms";
      if (index % 3 === 2) element.style.transitionDelay = "170ms";
      observer.observe(element);
    });
  } else {
    revealTargets.forEach(element => element.classList.add("visible"));
  }
})();