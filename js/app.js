/* ============================================
   YOUSSEF HOUNAT — SCROLL PORTFOLIO
   GSAP + Lenis + Canvas Frame Sequence
   ============================================ */

(function () {
  "use strict";

  const FRAME_COUNT = 192;
  const FRAME_SPEED = 2.0;
  const IMAGE_SCALE = 0.92;
  const FRAME_PATH = "frames/frame_";
  const FRAME_EXT = ".webp";

  // DOM
  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loader-fill");
  const loaderPercent = document.getElementById("loader-percent");
  const heroSection = document.getElementById("hero");
  const canvasWrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const scrollContainer = document.getElementById("scroll-container");
  const darkOverlay = document.getElementById("dark-overlay");
  const sections = document.querySelectorAll(".scroll-section");

  // State
  const frames = new Array(FRAME_COUNT);
  let currentFrame = -1;
  let bgColor = "#e8e4de";
  let loaded = 0;

  // =============================================
  // CANVAS SIZING
  // =============================================

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.scale(dpr, dpr);
    if (currentFrame >= 0) drawFrame(currentFrame);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // =============================================
  // FRAME LOADER — two-phase
  // =============================================

  function framePath(i) {
    return FRAME_PATH + String(i + 1).padStart(4, "0") + FRAME_EXT;
  }

  function loadFrame(index) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        frames[index] = img;
        loaded++;
        const pct = Math.round((loaded / FRAME_COUNT) * 100);
        loaderFill.style.width = pct + "%";
        loaderPercent.textContent = pct + "%";
        resolve();
      };
      img.onerror = () => {
        loaded++;
        resolve();
      };
      img.src = framePath(index);
    });
  }

  async function loadAllFrames() {
    // Phase 1: first 10 frames for fast first paint
    const first = [];
    for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) {
      first.push(loadFrame(i));
    }
    await Promise.all(first);

    // Draw first frame immediately
    if (frames[0]) {
      sampleBgColor(frames[0]);
      drawFrame(0);
      currentFrame = 0;
    }

    // Phase 2: remaining frames in parallel batches
    const batchSize = 20;
    for (let start = 10; start < FRAME_COUNT; start += batchSize) {
      const batch = [];
      for (let i = start; i < Math.min(start + batchSize, FRAME_COUNT); i++) {
        batch.push(loadFrame(i));
      }
      await Promise.all(batch);
    }

    // Hide loader with slight delay for smooth transition
    setTimeout(() => {
      loader.classList.add("hidden");
      init();
    }, 300);
  }

  // =============================================
  // CANVAS RENDERER — padded cover mode
  // =============================================

  function sampleBgColor(img) {
    const tmp = document.createElement("canvas");
    tmp.width = img.naturalWidth;
    tmp.height = img.naturalHeight;
    const tmpCtx = tmp.getContext("2d");
    tmpCtx.drawImage(img, 0, 0);
    const px = tmpCtx.getImageData(2, 2, 1, 1).data;
    bgColor = `rgb(${px[0]},${px[1]},${px[2]})`;
  }

  function drawFrame(index) {
    const img = frames[index];
    if (!img) return;

    const dpr = window.devicePixelRatio || 1;
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.min(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // =============================================
  // INIT — after all frames loaded
  // =============================================

  function init() {
    initLenis();
    initHeroTransition();
    initFrameScroll();
    initSections();
    initCounters();
    initMarquee();
    initDarkOverlay();
    positionSections();
  }

  // =============================================
  // LENIS SMOOTH SCROLL
  // =============================================

  function initLenis() {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // =============================================
  // HERO → CANVAS CIRCLE-WIPE
  // =============================================

  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        // Hero fades out
        heroSection.style.opacity = Math.max(0, 1 - p * 15);
        heroSection.style.pointerEvents = p > 0.05 ? "none" : "auto";
        // Canvas reveals via circle
        const wipeProgress = Math.min(1, Math.max(0, (p - 0.005) / 0.06));
        const radius = wipeProgress * 80;
        canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
      },
    });
  }

  // =============================================
  // FRAME-TO-SCROLL BINDING
  // =============================================

  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(
          Math.floor(accelerated * FRAME_COUNT),
          FRAME_COUNT - 1
        );
        if (index !== currentFrame) {
          currentFrame = index;
          // Re-sample bg color every 20 frames
          if (index % 20 === 0 && frames[index]) {
            sampleBgColor(frames[index]);
          }
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      },
    });
  }

  // =============================================
  // POSITION SECTIONS
  // =============================================

  function positionSections() {
    const containerHeight = scrollContainer.offsetHeight;
    sections.forEach((section) => {
      const enter = parseFloat(section.dataset.enter) / 100;
      const leave = parseFloat(section.dataset.leave) / 100;
      const mid = (enter + leave) / 2;
      section.style.top = mid * containerHeight + "px";
      section.style.transform = "translateY(-50%)";
    });
  }

  window.addEventListener("resize", positionSections);

  // =============================================
  // SECTION ANIMATION SYSTEM
  // =============================================

  function initSections() {
    sections.forEach((section) => {
      setupSectionAnimation(section);
    });
  }

  function setupSectionAnimation(section) {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === "true";
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .section-note, .cta-button, .cta-buttons, .stat, .stats-grid"
    );

    const tl = gsap.timeline({ paused: true });

    switch (type) {
      case "fade-up":
        tl.from(children, {
          y: 50,
          opacity: 0,
          stagger: 0.12,
          duration: 0.9,
          ease: "power3.out",
        });
        break;
      case "slide-left":
        tl.from(children, {
          x: -80,
          opacity: 0,
          stagger: 0.14,
          duration: 0.9,
          ease: "power3.out",
        });
        break;
      case "slide-right":
        tl.from(children, {
          x: 80,
          opacity: 0,
          stagger: 0.14,
          duration: 0.9,
          ease: "power3.out",
        });
        break;
      case "scale-up":
        tl.from(children, {
          scale: 0.85,
          opacity: 0,
          stagger: 0.12,
          duration: 1.0,
          ease: "power2.out",
        });
        break;
      case "rotate-in":
        tl.from(children, {
          y: 40,
          rotation: 3,
          opacity: 0,
          stagger: 0.1,
          duration: 0.9,
          ease: "power3.out",
        });
        break;
      case "stagger-up":
        tl.from(children, {
          y: 60,
          opacity: 0,
          stagger: 0.15,
          duration: 0.8,
          ease: "power3.out",
        });
        break;
      case "clip-reveal":
        tl.from(children, {
          clipPath: "inset(100% 0 0 0)",
          opacity: 0,
          stagger: 0.15,
          duration: 1.2,
          ease: "power4.inOut",
        });
        break;
    }

    let wasVisible = false;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: false,
      onUpdate: (self) => {
        const p = self.progress;
        const isVisible = p >= enter && p <= leave;
        const isPastLeave = p > leave;

        if (isVisible && !wasVisible) {
          section.classList.add("visible");
          section.style.opacity = 1;
          tl.play();
          wasVisible = true;
        } else if (!isVisible && wasVisible && !persist) {
          section.classList.remove("visible");
          section.style.opacity = 0;
          tl.reverse();
          wasVisible = false;
        } else if (persist && isPastLeave) {
          // Keep visible
          section.classList.add("visible");
          section.style.opacity = 1;
        } else if (!isVisible && !persist) {
          section.classList.remove("visible");
          section.style.opacity = 0;
        }
      },
    });
  }

  // =============================================
  // COUNTER ANIMATIONS
  // =============================================

  function initCounters() {
    document.querySelectorAll(".stat-number").forEach((el) => {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0");
      const obj = { val: 0 };

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const p = self.progress;
          // Stats are at 52-68% range
          if (p >= 0.52 && p <= 0.68) {
            const localP = (p - 0.52) / 0.16;
            const eased = 1 - Math.pow(1 - Math.min(localP * 2, 1), 3);
            obj.val = target * eased;
            el.textContent =
              decimals > 0 ? obj.val.toFixed(decimals) : Math.round(obj.val);
          }
        },
      });
    });
  }

  // =============================================
  // HORIZONTAL MARQUEE
  // =============================================

  function initMarquee() {
    document.querySelectorAll(".marquee-wrap").forEach((el) => {
      const speed = parseFloat(el.dataset.scrollSpeed) || -25;
      const textEl = el.querySelector(".marquee-text");

      gsap.to(textEl, {
        xPercent: speed,
        ease: "none",
        scrollTrigger: {
          trigger: scrollContainer,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      });

      // Fade marquee in/out
      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: false,
        onUpdate: (self) => {
          const p = self.progress;
          // Visible between 15% and 80%
          if (p > 0.12 && p < 0.80) {
            el.style.opacity = 1;
          } else {
            el.style.opacity = 0;
          }
        },
      });
    });
  }

  // =============================================
  // DARK OVERLAY
  // =============================================

  function initDarkOverlay() {
    // Two dark zones: stats (52-68%) and CTA (82-100%)
    const zones = [
      { enter: 0.52, leave: 0.68 },
      { enter: 0.82, leave: 1.01 },
    ];
    const fadeRange = 0.04;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;
        for (const zone of zones) {
          if (p >= zone.enter - fadeRange && p <= zone.enter) {
            opacity = Math.max(opacity, ((p - (zone.enter - fadeRange)) / fadeRange) * 0.92);
          } else if (p > zone.enter && p < zone.leave) {
            opacity = Math.max(opacity, 0.92);
          } else if (p >= zone.leave && p <= zone.leave + fadeRange) {
            opacity = Math.max(opacity, 0.92 * (1 - (p - zone.leave) / fadeRange));
          }
        }
        darkOverlay.style.opacity = opacity;
      },
    });
  }

  // =============================================
  // START
  // =============================================

  gsap.registerPlugin(ScrollTrigger);
  loadAllFrames();
})();
