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
    window.addEventListener("resize", () => {
      if (window.innerWidth > 680) closeMenu();
    });
  }

  const gallery = document.getElementById("gallery");
  const previous = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");

  if (gallery && previous && next) {
    const moveGallery = direction => {
      const item = gallery.querySelector(".gallery-item");
      const gap = 12;
      const amount = item ? item.getBoundingClientRect().width + gap : gallery.clientWidth * 0.8;
      gallery.scrollBy({ left: direction * amount, behavior: "smooth" });
    };
    previous.addEventListener("click", () => moveGallery(-1));
    next.addEventListener("click", () => moveGallery(1));
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = document.querySelectorAll(".section-topline, .about-heading, .about-copy, .gallery-item, .grain-copy, .grain-photo, .research-title, .research-copy, .method-words div, .contact-main");

  if (!reduceMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          activeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal");
      if (index % 3 === 1) element.style.transitionDelay = "80ms";
      observer.observe(element);
    });
  } else {
    revealTargets.forEach(element => element.classList.add("visible"));
  }
})();