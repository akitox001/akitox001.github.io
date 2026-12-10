(() => {
  "use strict";

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduceMotion = reduceMotionQuery.matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  document.body.classList.add("motion-ready");

  // Navigation: keep the existing menu, but make its state keyboard-friendly.
  const menuButton = document.getElementById("menuButton");
  const navPanel = document.getElementById("navPanel");

  if (menuButton && navPanel) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      navPanel.classList.remove("open");
    };

    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navPanel.classList.toggle("open", !isOpen);
    });

    navPanel.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener("click", closeMenu);
    });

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

  // Gallery controls, drag-to-scroll and keyboard navigation.
  const gallery = document.getElementById("gallery");
  const previous = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");

  if (gallery) {
    gallery.setAttribute("tabindex", "0");
    gallery.setAttribute("role", "region");
    gallery.setAttribute("aria-label", "Featured culinary photography");

    const firstItem = gallery.querySelector(".gallery-item");
    const galleryGap = () => {
      const styles = getComputedStyle(gallery);
      return parseFloat(styles.columnGap || styles.gap) || 6;
    };
    const step = () => firstItem
      ? firstItem.getBoundingClientRect().width + galleryGap()
      : gallery.clientWidth * .8;

    const updateButtons = () => {
      if (!previous || !next) return;
      previous.disabled = gallery.scrollLeft <= 2;
      next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 3;
    };

    if (previous) previous.addEventListener("click", () => gallery.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" }));
    if (next) next.addEventListener("click", () => gallery.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" }));

    gallery.addEventListener("scroll", updateButtons, { passive: true });
    gallery.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        gallery.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        gallery.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" });
      }
    });

    // Mouse drag is enabled only for a fine pointer; touch retains native swiping.
    if (finePointer && !reduceMotion) {
      let pointerDown = false;
      let startX = 0;
      let startScroll = 0;
      let moved = false;

      gallery.addEventListener("pointerdown", event => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        pointerDown = true;
        moved = false;
        startX = event.clientX;
        startScroll = gallery.scrollLeft;
        gallery.classList.add("is-dragging");
        gallery.setPointerCapture(event.pointerId);
      });

      gallery.addEventListener("pointermove", event => {
        if (!pointerDown) return;
        const delta = event.clientX - startX;
        if (Math.abs(delta) > 4) moved = true;
        if (moved) {
          gallery.scrollLeft = startScroll - delta;
          event.preventDefault();
        }
      });

      const finishDrag = () => {
        pointerDown = false;
        gallery.classList.remove("is-dragging");
      };
      gallery.addEventListener("pointerup", finishDrag);
      gallery.addEventListener("pointercancel", finishDrag);
      gallery.addEventListener("lostpointercapture", finishDrag);
      gallery.addEventListener("click", event => {
        if (moved) {
          event.preventDefault();
          event.stopPropagation();
          moved = false;
        }
      }, true);
    }

    window.addEventListener("resize", updateButtons, { passive: true });
    updateButtons();
  }

  // Preserve existing image fallbacks for the few externally backed gallery images.
  document.querySelectorAll("img[data-fallback]").forEach(image => {
    image.addEventListener("error", () => {
      const fallback = image.dataset.fallback;
      if (fallback && image.src !== fallback) image.src = fallback;
    }, { once: true });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Scroll reveal: selectors are aligned with the current page markup.
  const revealTargets = [
    ...document.querySelectorAll(
      ".work-heading > *, .gallery-item, .grain-content > *, " +
      ".grain-lab-heading > *, .grain-lab-card, .alchemy-content > *, " +
      ".about .section-topline, .about-heading, .about-copy > *, " +
      ".contact-top, .contact-main > *, .footer > *"
    )
  ];

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach(element => element.classList.add("is-in"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -48px 0px" });

    revealTargets.forEach((element, index) => {
      element.classList.add("motion-reveal");
      element.style.setProperty("--motion-delay", (index % 5) * 55 + "ms");
      revealObserver.observe(element);
    });
  }

  // Active-section navigation indicator.
  const sections = [...document.querySelectorAll("main section[id]")];
  const navLinks = navPanel ? [...navPanel.querySelectorAll('a[href^="#"]')] : [];

  const updateActiveSection = () => {
    if (!sections.length || !navLinks.length) return;
    const marker = window.innerHeight * .38;
    let current = sections[0];
    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom > marker) current = section;
    });

    const navSectionId = current.id === "grain-lab" ? "grain" : current.id;
    navLinks.forEach(link => {
      const active = link.hash === "#" + navSectionId;
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  if ("IntersectionObserver" in window && sections.length) {
    const sectionObserver = new IntersectionObserver(updateActiveSection, {
      rootMargin: "-30% 0px -55% 0px",
      threshold: 0
    });
    sections.forEach(section => sectionObserver.observe(section));
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    updateActiveSection();
  }

  // Subtle image depth on scroll. The current site uses background scenes and
  // the grain research cards, so target those real elements directly.
  const parallaxTargets = reduceMotion ? [] : [
    ...document.querySelectorAll(
      ".visual-hero .hero-scene, .reference-work .gallery-item img, " +
      ".grain-lab-card img, .grain-visual, .alchemy-visual"
    )
  ];

  let scrollFramePending = false;
  const progressBar = document.querySelector(".scroll-progress");

  const updateScrollEffects = () => {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const viewportCenter = viewportHeight * .5;
    const page = document.documentElement;
    const maxScroll = Math.max(1, page.scrollHeight - viewportHeight);
    const progress = clamp(window.scrollY / maxScroll, 0, 1);

    if (progressBar) progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";

    parallaxTargets.forEach(element => {
      const rect = element.getBoundingClientRect();
      const center = rect.top + rect.height * .5;
      const distance = clamp((viewportCenter - center) / viewportHeight, -1, 1);
      const shift = clamp(distance * viewportHeight * .035, -30, 30);
      element.style.setProperty("--parallax-y", shift.toFixed(1) + "px");
    });

    updateActiveSection();
  };

  const requestScrollUpdate = () => {
    if (scrollFramePending) return;
    scrollFramePending = true;
    window.requestAnimationFrame(() => {
      updateScrollEffects();
      scrollFramePending = false;
    });
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollEffects();

  // Low-amplitude pointer tilt and a soft ambient glow, desktop only.
  if (finePointer && !reduceMotion) {
    const glow = document.createElement("div");
    glow.className = "motion-cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    document.body.classList.add("motion-pointer");

    let pointerFramePending = false;
    let pointerX = 0;
    let pointerY = 0;

    window.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFramePending) return;
      pointerFramePending = true;
      window.requestAnimationFrame(() => {
        glow.style.left = pointerX + "px";
        glow.style.top = pointerY + "px";
        pointerFramePending = false;
      });
    }, { passive: true });

    const tiltCards = document.querySelectorAll(".gallery-item, .grain-lab-card");
    tiltCards.forEach(card => {
      card.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width);
        const y = (event.clientY - rect.top) / Math.max(1, rect.height);
        card.style.setProperty("--tilt-x", ((x - .5) * 3.2).toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", ((.5 - y) * 3.2).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });

    const magneticTargets = document.querySelectorAll(
      ".hero-cta, .feature-link, .underlined-link, .contact-action a, .gallery-controls button, .menu-button"
    );
    magneticTargets.forEach(element => {
      element.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = element.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) * .11;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * .11;
        element.style.setProperty("--mag-x", clamp(dx, -5, 5).toFixed(1) + "px");
        element.style.setProperty("--mag-y", clamp(dy, -5, 5).toFixed(1) + "px");
      });
      element.addEventListener("pointerleave", () => {
        element.style.setProperty("--mag-x", "0px");
        element.style.setProperty("--mag-y", "0px");
      });
    });
  }
})();