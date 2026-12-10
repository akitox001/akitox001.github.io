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
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
    document.addEventListener("click", event => {
      if (!navPanel.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 680) closeMenu(); });
  }

  const gallery = document.getElementById("gallery");
  const previous = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");
  if (gallery && previous && next) {
    const firstItem = gallery.querySelector(".gallery-item");
    const step = () => firstItem
      ? firstItem.getBoundingClientRect().width + parseFloat(getComputedStyle(gallery).columnGap || 12)
      : gallery.clientWidth * .8;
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


  document.querySelectorAll("img[data-fallback]").forEach(image => {
    image.addEventListener("error", () => {
      if (image.dataset.fallback && image.src !== image.dataset.fallback) {
        image.src = image.dataset.fallback;
      }
    }, { once: true });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const progressBar = document.querySelector(".scroll-progress");
  const parallaxImages = reduceMotion ? [] : [
    ...document.querySelectorAll(".hero-image img, .gallery-item img, .grain-photo img")
  ];
  const driftingText = reduceMotion ? [] : [
    ...document.querySelectorAll(".hero-subline p, .about-heading, .work-heading h2, .grain-copy h2, .research-title h2, .contact-main h2")
  ];

  parallaxImages.forEach((image, index) => {
    image.dataset.parallax = index === 0 ? "0.105" : index === 4 ? "0.075" : "0.065";
  });
  driftingText.forEach((element, index) => {
    element.classList.add("scroll-drift");
    element.dataset.drift = index % 2 === 0 ? "0.018" : "-0.014";
  });

  let framePending = false;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const updateScrollEffects = () => {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const viewportCenter = viewportHeight * .5;
    const page = document.documentElement;
    const maxScroll = Math.max(1, page.scrollHeight - viewportHeight);
    const progress = clamp(window.scrollY / maxScroll, 0, 1);
    if (progressBar) progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";

    parallaxImages.forEach(image => {
      const rect = image.parentElement.getBoundingClientRect();
      const center = rect.top + rect.height * .5;
      const distance = clamp((viewportCenter - center) / viewportHeight, -1.1, 1.1);
      const speed = Number(image.dataset.parallax) || .06;
      const maxShift = image.parentElement.classList.contains("hero-image") ? 52 : 34;
      const shift = clamp(distance * viewportHeight * speed, -maxShift, maxShift);
      image.style.setProperty("--parallax-shift", shift.toFixed(1) + "px");
    });

    driftingText.forEach(element => {
      const rect = element.getBoundingClientRect();
      const center = rect.top + rect.height * .5;
      const distance = clamp((viewportCenter - center) / viewportHeight, -1, 1);
      const speed = Number(element.dataset.drift) || .015;
      const shift = clamp(distance * viewportHeight * speed, -18, 18);
      element.style.setProperty("--text-shift", shift.toFixed(1) + "px");
    });
  };

  const requestScrollUpdate = () => {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      updateScrollEffects();
      framePending = false;
    });
  };
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollEffects();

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