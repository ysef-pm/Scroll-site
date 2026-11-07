/* ============================================
   YOUSSEF HOUNAT — TESTIMONIALS PAGE
   Cursor, magnetic buttons, reveal-on-scroll
   ============================================ */

(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // =============================================
  // REVEAL ON SCROLL
  // =============================================

  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in-view"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    items.forEach((el) => observer.observe(el));
  }

  // =============================================
  // CUSTOM CURSOR — dot + trailing ring
  // =============================================

  function initCursor() {
    if (!fine || typeof gsap === "undefined") return;

    const dot = document.getElementById("cursor-dot");
    const ring = document.getElementById("cursor-ring");
    if (!dot || !ring) return;

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2.out" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3.out" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3.out" });

    let shown = false;

    window.addEventListener("mousemove", (e) => {
      if (!shown) {
        gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
        gsap.to([dot, ring], { opacity: 1, duration: 0.3 });
        shown = true;
      }
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    });

    document.addEventListener("mouseleave", () => {
      gsap.to([dot, ring], { opacity: 0, duration: 0.3 });
      shown = false;
    });

    const interactive = "a, button, [data-magnetic]";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest(interactive)) document.body.classList.add("cursor-hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(interactive)) document.body.classList.remove("cursor-hover");
    });
  }

  // =============================================
  // MAGNETIC BUTTONS
  // =============================================

  function initMagnetic() {
    if (!fine || reducedMotion || typeof gsap === "undefined") return;

    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const strength = 0.25;
      const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out", overwrite: false });
      const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out", overwrite: false });

      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        xTo((e.clientX - rect.left - rect.width / 2) * strength);
        yTo((e.clientY - rect.top - rect.height / 2) * strength);
      });

      el.addEventListener("mouseleave", () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  // =============================================
  // START
  // =============================================

  initReveal();
  initCursor();
  initMagnetic();
})();
