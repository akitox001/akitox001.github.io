(() => {
  "use strict";

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduceMotion = reduceMotionQuery.matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const hasObserver = "IntersectionObserver" in window;

  document.body.classList.add("motion-ready");
  if (!reduceMotion && hasObserver) document.body.classList.add("motion-enhanced");

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const scrollBehavior = reduceMotion ? "auto" : "smooth";

  // Fixed header and accessible navigation.
  const header = document.querySelector(".header");
  const menuButton = document.getElementById("menuButton");
  const navPanel = document.getElementById("navPanel");

  const closeMenu = () => {
    if (!menuButton || !navPanel) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navPanel.classList.remove("open");
  };

  if (menuButton && navPanel) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navPanel.classList.toggle("open", !isOpen);
    });
    navPanel.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click", closeMenu));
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

  // Scroll gallery controls, touch swiping, mouse dragging and arrow-key support.
  const gallery = document.getElementById("gallery");
  const previous = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");

  if (gallery) {
    gallery.setAttribute("tabindex", "0");
    gallery.setAttribute("role", "region");
    gallery.setAttribute("aria-label", "Featured culinary photography");

    const firstItem = gallery.querySelector(".gallery-item");
    const getGap = () => {
      const style = getComputedStyle(gallery);
      return parseFloat(style.columnGap || style.gap) || 6;
    };
    const step = () => firstItem
      ? firstItem.getBoundingClientRect().width + getGap()
      : gallery.clientWidth * .8;

    const updateGalleryButtons = () => {
      if (!previous || !next) return;
      previous.disabled = gallery.scrollLeft <= 2;
      next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 3;
    };

    if (previous) previous.addEventListener("click", () => gallery.scrollBy({ left: -step(), behavior: scrollBehavior }));
    if (next) next.addEventListener("click", () => gallery.scrollBy({ left: step(), behavior: scrollBehavior }));

    gallery.addEventListener("scroll", updateGalleryButtons, { passive: true });
    gallery.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        gallery.scrollBy({ left: step(), behavior: scrollBehavior });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        gallery.scrollBy({ left: -step(), behavior: scrollBehavior });
      }
    });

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
        if (!moved) return;
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }, true);
    }

    window.addEventListener("resize", updateGalleryButtons, { passive: true });
    updateGalleryButtons();
  }

  // Existing fallbacks for externally-backed photographs.
  document.querySelectorAll("img[data-fallback]").forEach(image => {
    image.addEventListener("error", () => {
      const fallback = image.dataset.fallback;
      if (fallback && image.src !== fallback) image.src = fallback;
    }, { once: true });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Repeatable scroll reveals. Elements animate in as they enter the viewport
  // and reset as they leave, so the scroll interaction is visible in both directions.
  const revealTargets = [
    ...document.querySelectorAll(
      ".reference-work .work-heading > *, .reference-work .gallery-item, " +
      ".reference-feature .grain-content, .grain-lab-heading, .grain-lab-card, " +
      ".alchemy-feature .alchemy-content, .about .section-topline, " +
      ".about-heading, .about-copy > *, .contact-top, .contact-main > *, .footer > *"
    )
  ];

  const imageTargets = [
    ...document.querySelectorAll(
      ".reference-work .gallery-item img, .grain-lab-card img"
    )
  ];

  if (reduceMotion || !hasObserver) {
    revealTargets.forEach(element => element.classList.add("motion-reveal", "is-in"));
    imageTargets.forEach(image => image.classList.add("motion-image", "is-in"));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -9% 0px"
    });

    revealTargets.forEach((element, index) => {
      element.classList.add("motion-reveal");
      const siblingIndex = element.parentElement
        ? [...element.parentElement.children].indexOf(element)
        : index;
      element.style.setProperty("--motion-delay", (Math.max(0, siblingIndex) % 5) * 90 + "ms");
      revealObserver.observe(element);
    });

    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      });
    }, {
      threshold: 0.18,
      rootMargin: "0px 0px -7% 0px"
    });

    imageTargets.forEach((image, index) => {
      image.classList.add("motion-image");
      image.style.setProperty("--image-delay", (index % 3) * 100 + "ms");
      imageObserver.observe(image);
    });
  }

  // Current section follows the navigation, with both rice sections under one
  // Grain Notebook item.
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

    const currentNavId = current.id === "grain-lab" || current.id === "scrollExpand" ? "grain" : current.id === "interactive-study" ? "home" : current.id;
    navLinks.forEach(link => {
      if (link.hash === "#" + currentNavId) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  // Scroll progress, fixed-header state and stronger image/text parallax.
  const progressBar = document.querySelector(".scroll-progress");
  const hero = document.querySelector(".visual-hero");
  const heroScene = document.querySelector(".visual-hero .hero-scene");
  const heroCopy = document.querySelector(".visual-hero .hero-copy");
  const parallaxTargets = reduceMotion ? [] : [
    ...document.querySelectorAll(
      ".reference-work .gallery-item img, .grain-lab-card img, .grain-visual, .alchemy-visual"
    )
  ];

  let scrollFramePending = false;

  const updateScrollEffects = () => {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportHeight);
    const progress = clamp(window.scrollY / maxScroll, 0, 1);

    if (progressBar) progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 42);

    if (!reduceMotion && hero && heroScene) {
      const heroRect = hero.getBoundingClientRect();
      const scrolledThroughHero = clamp(-heroRect.top / Math.max(1, heroRect.height), 0, 1.2);
      heroScene.style.setProperty("--hero-parallax", (scrolledThroughHero * 115).toFixed(1) + "px");
      if (heroCopy) {
        heroCopy.style.setProperty("--hero-copy-shift", (scrolledThroughHero * -54).toFixed(1) + "px");
        heroCopy.style.opacity = String(clamp(1 - scrolledThroughHero * 1.35, 0, 1));
      }
    }

    parallaxTargets.forEach(element => {
      const rect = element.getBoundingClientRect();
      const center = rect.top + rect.height * .5;
      const distance = clamp((viewportHeight * .5 - center) / viewportHeight, -1, 1);
      const strength = element.matches(".grain-visual, .alchemy-visual") ? 78 : 62;
      const shift = clamp(distance * strength, -strength, strength);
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

  // Click-to-expand photography viewer. Includes the food gallery and grain
  // notebook; arrow buttons and keyboard arrows move between photographs.
  const lightboxImages = [
    ...document.querySelectorAll(".reference-work .gallery-item img, .grain-lab-card img")
  ];

  if (lightboxImages.length) {
    const dialog = document.createElement("dialog");
    dialog.className = "akito-lightbox";
    dialog.setAttribute("aria-label", "Photography viewer");

    const shell = document.createElement("div");
    shell.className = "akito-lightbox-shell";

    const toolbar = document.createElement("div");
    toolbar.className = "akito-lightbox-toolbar";

    const label = document.createElement("span");
    label.textContent = "AKITO / IMAGE STUDY";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "akito-lightbox-close";
    closeButton.setAttribute("aria-label", "Close image viewer");
    closeButton.textContent = "CLOSE  ×";
    closeButton.addEventListener("click", () => dialog.close());

    toolbar.append(label, closeButton);

    const figure = document.createElement("figure");
    figure.className = "akito-lightbox-figure";

    const largeImage = document.createElement("img");
    largeImage.alt = "";

    const caption = document.createElement("figcaption");
    figure.append(largeImage, caption);

    const controls = document.createElement("div");
    controls.className = "akito-lightbox-controls";

    const previousImage = document.createElement("button");
    previousImage.type = "button";
    previousImage.textContent = "← PREVIOUS";
    previousImage.setAttribute("aria-label", "Previous photograph");

    const counter = document.createElement("span");
    counter.className = "akito-lightbox-counter";

    const nextImage = document.createElement("button");
    nextImage.type = "button";
    nextImage.textContent = "NEXT →";
    nextImage.setAttribute("aria-label", "Next photograph");

    controls.append(previousImage, counter, nextImage);
    shell.append(toolbar, figure, controls);
    dialog.appendChild(shell);
    document.body.appendChild(dialog);

    let activeImageIndex = 0;

    const showImage = index => {
      activeImageIndex = (index + lightboxImages.length) % lightboxImages.length;
      const source = lightboxImages[activeImageIndex];
      const card = source.closest("figure");
      const heading = card ? card.querySelector("figcaption strong") : null;
      const description = heading ? heading.textContent.trim() : source.alt;

      largeImage.src = source.currentSrc || source.src;
      largeImage.alt = source.alt || description || "Culinary photograph";
      caption.textContent = description || "Culinary photograph";
      counter.textContent = String(activeImageIndex + 1).padStart(2, "0") +
        " / " + String(lightboxImages.length).padStart(2, "0");
    };

    const openImage = index => {
      showImage(index);
      if (!dialog.open) dialog.showModal();
      closeButton.focus();
    };

    lightboxImages.forEach((image, index) => {
      image.setAttribute("tabindex", "0");
      image.setAttribute("role", "button");
      image.setAttribute("aria-haspopup", "dialog");
      image.setAttribute("aria-label", "Open photograph: " + (image.alt || "culinary study"));

      image.addEventListener("click", () => openImage(index));
      image.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openImage(index);
        }
      });
    });

    previousImage.addEventListener("click", () => showImage(activeImageIndex - 1));
    nextImage.addEventListener("click", () => showImage(activeImageIndex + 1));

    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showImage(activeImageIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showImage(activeImageIndex + 1);
      }
    });
  }

  // Noticeable desktop-only tilt, magnetic buttons and a cursor-following glow.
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

    document.querySelectorAll(".gallery-item, .grain-lab-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width);
        const y = (event.clientY - rect.top) / Math.max(1, rect.height);
        card.style.setProperty("--tilt-x", ((x - .5) * 7).toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", ((.5 - y) * 7).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });

    document.querySelectorAll(
      ".hero-cta, .feature-link, .underlined-link, .contact-action a, .gallery-controls button, .menu-button"
    ).forEach(element => {
      element.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = element.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width * .5)) * .2;
        const dy = (event.clientY - (rect.top + rect.height * .5)) * .2;
        element.style.setProperty("--mag-x", clamp(dx, -9, 9).toFixed(1) + "px");
        element.style.setProperty("--mag-y", clamp(dy, -9, 9).toFixed(1) + "px");
      });
      element.addEventListener("pointerleave", () => {
        element.style.setProperty("--mag-x", "0px");
        element.style.setProperty("--mag-y", "0px");
      });
    });
  }
})();