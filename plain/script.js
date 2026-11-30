/* =========================================================
   Cedi — portfolio interactions
   Vanilla ES6. No dependencies.
   ========================================================= */
(() => {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /* -------------------------------------------------------
     Header + fixed route line
     ------------------------------------------------------- */
  const header = doc.getElementById("site-header");
  const routeFill = doc.querySelector(".route-line span");

  function updateRoute() {
    if (!routeFill) return;
    const scrollable = root.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0;
    routeFill.style.transform = `scaleY(${progress})`;
  }

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 18);
  }

  /* -------------------------------------------------------
     Scroll spy
     ------------------------------------------------------- */
  const navLinks = Array.from(doc.querySelectorAll(".nav-desktop a[href^='#']"));
  const spyTargets = navLinks
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const el = doc.getElementById(id);
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  function updateSpy() {
    if (!spyTargets.length) return;
    const line = window.scrollY + window.innerHeight * 0.34;
    let active = null;
    let activeTop = -Infinity;

    for (const target of spyTargets) {
      const top = target.el.getBoundingClientRect().top + window.scrollY;
      if (top <= line && top > activeTop) {
        active = target;
        activeTop = top;
      }
    }

    for (const target of spyTargets) {
      target.link.classList.toggle("is-active", target === active);
      if (target === active) target.link.setAttribute("aria-current", "true");
      else target.link.removeAttribute("aria-current");
    }
  }

  /* -------------------------------------------------------
     Mobile drawer
     ------------------------------------------------------- */
  const toggle = doc.querySelector(".nav-toggle");
  const drawer = doc.getElementById("mobile-menu");
  const drawerLinks = drawer ? Array.from(drawer.querySelectorAll("a")) : [];
  let menuOpen = false;

  function setMenu(open) {
    if (!toggle || !drawer) return;
    menuOpen = open;
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.hidden = !open;
    doc.body.classList.toggle("is-locked", open);

    if (open) {
      const first = drawer.querySelector("a");
      if (first) window.setTimeout(() => first.focus({ preventScroll: true }), 60);
    }
  }

  if (toggle && drawer) {
    toggle.addEventListener("click", () => setMenu(!menuOpen));

    drawerLinks.forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenu(false);
        toggle.focus({ preventScroll: true });
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 920 && menuOpen) setMenu(false);
    });
  }

  /* -------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------- */
  const revealItems = doc.querySelectorAll(".reveal");

  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* -------------------------------------------------------
     Terminal typing
     ------------------------------------------------------- */
  const terminalScreen = doc.querySelector(".terminal-screen");
  const terminalWrap = terminalScreen ? terminalScreen.closest(".browser-wrap") : null;
  let terminalJobs = [];
  let terminalRun = 0;
  let terminalStarted = false;

  function readTerminalText(node) {
    let text = "";
    node.childNodes.forEach((child) => {
      text += child.nodeName === "BR" ? "\n" : child.textContent;
    });
    return text.trim();
  }

  if (terminalScreen) {
    terminalJobs = Array.from(terminalScreen.querySelectorAll(".terminal-block")).map((block) => {
      const command = block.querySelector(".terminal-command");
      const output = block.querySelector(".terminal-out");
      const commandText = command ? command.textContent.trim() : "";
      const outputText = output ? readTerminalText(output) : "";

      if (command) command.textContent = "";
      if (output) output.textContent = "";

      return { block, command, output, commandText, outputText };
    });
  }

  function fillTerminal() {
    if (!terminalScreen) return;
    terminalJobs.forEach((job) => {
      job.block.classList.add("is-visible");
      if (job.command) job.command.textContent = job.commandText;
      if (job.output) job.output.textContent = job.outputText;
    });
    terminalScreen.dataset.typing = "done";
  }

  function finishTerminal() {
    if (!terminalScreen) return;
    terminalStarted = true;
    terminalRun += 1;
    fillTerminal();
  }

  const terminalWait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  async function typeTerminalText(element, text, run, speed) {
    for (let index = 1; index <= text.length; index += 1) {
      if (run !== terminalRun) return false;
      element.textContent = text.slice(0, index);
      const character = text[index - 1];
      const beat = /[.,/]/.test(character) ? 60 : 0;
      await terminalWait(speed + beat);
    }
    return run === terminalRun;
  }

  async function playTerminal() {
    if (!terminalScreen || terminalStarted) return;
    if (reduceMotion.matches) {
      finishTerminal();
      return;
    }

    terminalStarted = true;
    terminalRun += 1;
    const run = terminalRun;
    terminalScreen.dataset.typing = "active";
    await terminalWait(280);

    for (const job of terminalJobs) {
      if (run !== terminalRun) return;
      job.block.classList.add("is-visible");

      if (job.command) {
        const typed = await typeTerminalText(job.command, job.commandText, run, 45);
        if (!typed) return;
        await terminalWait(130);
      }

      if (job.output) {
        const typed = await typeTerminalText(job.output, job.outputText, run, 11);
        if (!typed) return;
        await terminalWait(210);
      } else {
        await terminalWait(180);
      }
    }

    if (run === terminalRun) terminalScreen.dataset.typing = "done";
  }

  if (terminalScreen && terminalJobs.length) {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      finishTerminal();
    } else {
      const terminalObserver = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          terminalObserver.disconnect();
          window.setTimeout(playTerminal, 260);
        },
        { threshold: 0.3 }
      );
      terminalObserver.observe(terminalWrap || terminalScreen);
    }
  }

  /* -------------------------------------------------------
     Hero mouse parallax
     ------------------------------------------------------- */
  const hero = doc.querySelector(".hero");
  const parallaxItems = hero ? Array.from(hero.querySelectorAll("[data-parallax-speed]")) : [];
  let parallaxFrame = 0;
  let parallaxEnabled = false;

  function queueParallax(event) {
    if (!hero || parallaxFrame) return;
    const rect = hero.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;

    parallaxFrame = window.requestAnimationFrame(() => {
      parallaxItems.forEach((item) => {
        const speed = Number(item.dataset.parallaxSpeed || 0);
        const y = clamp(ny * speed, -speed, speed).toFixed(2);
        item.style.setProperty("--p-y", `${y}px`);
      });
      parallaxFrame = 0;
    });
  }

  function resetParallax() {
    parallaxItems.forEach((item) => item.style.setProperty("--p-y", "0px"));
  }

  function setParallax() {
    const shouldEnable =
      window.innerWidth > 900 &&
      window.matchMedia("(pointer: fine)").matches &&
      !reduceMotion.matches;

    if (shouldEnable === parallaxEnabled) return;
    parallaxEnabled = shouldEnable;

    if (shouldEnable && hero) {
      hero.addEventListener("pointermove", queueParallax);
      hero.addEventListener("pointerleave", resetParallax);
    } else if (hero) {
      hero.removeEventListener("pointermove", queueParallax);
      hero.removeEventListener("pointerleave", resetParallax);
      resetParallax();
    }
  }

  setParallax();

  /* -------------------------------------------------------
     Sticky project reel
     ------------------------------------------------------- */
  const reel = doc.getElementById("showcase");
  const slides = reel ? Array.from(reel.querySelectorAll(".reel-slide")) : [];
  const dots = reel ? Array.from(reel.querySelectorAll(".reel-dots .dot")) : [];
  const captionIndex = doc.getElementById("reel-caption-index");
  const captionTitle = doc.getElementById("reel-caption-title");
  const captionTag = doc.getElementById("reel-caption-tag");
  const reelUrl = doc.getElementById("reel-url");
  const reelOpen = doc.getElementById("reel-open");
  const reelOpenLabel = doc.getElementById("reel-open-label");
  let currentSlide = -1;

  function setSlide(index) {
    if (!slides.length || index === currentSlide) return;
    currentSlide = index;
    const slide = slides[index];
    if (!slide) return;
    const total = String(slides.length).padStart(2, "0");
    const number = String(index + 1).padStart(2, "0");

    slides.forEach((item, i) => item.classList.toggle("is-active", i === index));
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });

    if (captionIndex) captionIndex.textContent = `${number} / ${total}`;
    if (captionTitle) captionTitle.textContent = slide.dataset.title || "";
    if (captionTag) captionTag.textContent = slide.dataset.tag || "";
    if (reelUrl) reelUrl.textContent = slide.dataset.url || "";

    if (reelOpen) {
      const href = slide.dataset.href || "#";
      const external = /^https?:/i.test(href);
      reelOpen.href = href;
      reelOpen.target = external ? "_blank" : "_self";
      if (external) reelOpen.rel = "noreferrer noopener";
      else reelOpen.removeAttribute("rel");
      if (reelOpenLabel) reelOpenLabel.textContent = slide.dataset.linkLabel || "Open project";
    }
  }

  function updateReel() {
    if (!reel || !slides.length) return;
    const rect = reel.getBoundingClientRect();
    const travel = reel.offsetHeight - window.innerHeight;
    const progress = travel > 0 ? clamp(-rect.top / travel, 0, 1) : 0;
    const index = clamp(Math.floor(progress * slides.length), 0, slides.length - 1);
    setSlide(index);
  }

  function scrollToSlide(index) {
    if (!reel || !slides.length) return;
    const top = reel.getBoundingClientRect().top + window.scrollY;
    const travel = reel.offsetHeight - window.innerHeight;
    const target = top + ((index + 0.5) / slides.length) * travel;
    window.scrollTo({
      top: target,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  }

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => scrollToSlide(index));
  });

  if (reel && slides.length) {
    reel.style.setProperty("--reel-count", String(slides.length));
    setSlide(0);
  }

  /* -------------------------------------------------------
     Projects: curved drag slider + expanding dialog
     ------------------------------------------------------- */
  const cylinder = doc.querySelector("[data-cyl]");
  const cylModal = doc.getElementById("project-dialog");

  if (cylinder && cylModal) {
    const section = cylinder.closest("section");
    const scene = cylinder.querySelector(".cyl-scene");
    const stage = cylinder.querySelector(".cyl-stage");
    const cards = Array.from(cylinder.querySelectorAll(".cyl-card"));
    const cursor = cylinder.querySelector(".cyl-cursor");
    const statusEl = cylinder.querySelector("[data-cyl-status]");
    const panel = cylModal.querySelector(".cyl-panel");
    const content = cylModal.querySelector(".cyl-panel-content");
    const closeButton = cylModal.querySelector(".cyl-close");
    const total = cards.length;
    const easeOut = "cubic-bezier(0.2, 0.8, 0.2, 1)";
    const mod = (value, m) => ((value % m) + m) % m;
    // nearest signed distance round the loop, in cards
    const wrapIdx = (d) => mod(d + total / 2, total) - total / 2;

    let cardWidth = 0;
    let pos = 0; // which card sits in the centre (fractional while moving)
    let target = 0;
    let index = 0;
    let frontIndex = -1;
    let frame = 0;
    let lastTime = 0;
    let drag = null;
    let suppressClick = false;
    let wheelAcc = 0;
    let wheelLock = 0;
    let openIndex = -1;
    let animating = false;
    let background = [];
    const cur = { x: 0, y: 0, tx: 0, ty: 0, on: false };

    cards.forEach((card, i) => {
      const heading = card.querySelector("h3");
      const title = heading ? heading.textContent.trim() : `Project ${i + 1}`;
      card.dataset.title = title;
      card.setAttribute("aria-label", `${title}, open project details`);
      // The face is a preview: its links work inside the dialog instead.
      card.querySelectorAll("a").forEach((link) => {
        link.setAttribute("tabindex", "-1");
        link.setAttribute("aria-hidden", "true");
      });
    });

    function setFront(i) {
      if (frontIndex >= 0) cards[frontIndex].classList.remove("is-front");
      frontIndex = i;
      cards[i].classList.add("is-front");
      if (statusEl) statusEl.textContent = `Project ${i + 1} of ${total}: ${cards[i].dataset.title}`;
    }

    function render() {
      const centre = stage.clientWidth / 2 - cardWidth / 2;
      cards.forEach((card, i) => {
        const d = wrapIdx(i - pos);
        card.style.transform = `translate3d(${(centre + d * cardWidth).toFixed(2)}px, 0, 0)`;
        card.style.setProperty("--px", `${(-d * cardWidth * 0.12).toFixed(1)}px`);
        card.style.setProperty("--shade", (Math.min(Math.abs(d), 1.5) * 0.24).toFixed(3));
      });
      const nearest = mod(Math.round(pos), total);
      if (nearest !== frontIndex) setFront(nearest);
      if (cur.on) cursor.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`;
    }

    function tick(now) {
      const dt = Math.min(now - (lastTime || now), 64);
      lastTime = now;
      const instant = reduceMotion.matches;
      const k = instant ? 1 : 1 - Math.exp(-dt / 110);
      const kc = instant ? 1 : 1 - Math.exp(-dt / 55);
      if (!drag) pos += (target - pos) * k;
      cur.x += (cur.tx - cur.x) * kc;
      cur.y += (cur.ty - cur.y) * kc;
      render();

      const settled =
        !drag &&
        Math.abs(target - pos) < 0.0005 &&
        Math.abs(cur.tx - cur.x) < 0.3 &&
        Math.abs(cur.ty - cur.y) < 0.3;
      if (settled) {
        pos = target;
        render();
        frame = 0;
        lastTime = 0;
        return;
      }
      frame = window.requestAnimationFrame(tick);
    }

    function kick() {
      if (!frame) frame = window.requestAnimationFrame(tick);
    }

    function goTo(i) {
      index = mod(i, total);
      target += wrapIdx(index - mod(target, total)); // shortest way round
      kick();
    }

    function measure() {
      cardWidth = cards[0].offsetWidth + parseFloat(getComputedStyle(cards[0]).marginLeft) * 2;
      render();
    }

    /* --- glass drag cursor --- */
    function moveCursor(event) {
      if (event.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      cur.tx = event.clientX - rect.left;
      cur.ty = event.clientY - rect.top;
      if (!cur.on) {
        cur.on = true;
        cur.x = cur.tx;
        cur.y = cur.ty;
        stage.classList.add("has-cursor");
      }
      kick();
    }

    stage.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse" || drag) return;
      cur.on = false;
      stage.classList.remove("has-cursor");
    });

    /* --- drag / swipe with inertia --- */
    stage.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || openIndex >= 0) return;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: pos,
        moved: false,
        lastX: event.clientX,
        lastT: event.timeStamp,
        v: 0,
      };
    });

    stage.addEventListener("pointermove", (event) => {
      moveCursor(event);
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;

      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        // a mostly vertical gesture is a page scroll, not a drag
        if (Math.abs(event.clientY - drag.y) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.moved = true;
        drag.start = pos;
        drag.x = event.clientX;
        target = pos;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add("is-dragging");
        kick();
      }

      pos = drag.start - (event.clientX - drag.x) / cardWidth;
      const dt = event.timeStamp - drag.lastT;
      if (dt > 0) drag.v = 0.75 * ((event.clientX - drag.lastX) / dt) + 0.25 * drag.v;
      drag.lastX = event.clientX;
      drag.lastT = event.timeStamp;
    });

    function endDrag(event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moved) {
        // glide on the release velocity, then settle on the nearest card
        target = Math.round(pos - (drag.v * 260) / cardWidth);
        index = mod(target, total);
        stage.classList.remove("is-dragging");
        suppressClick = true;
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
      drag = null;
      kick();
    }

    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    // trackpad horizontal swipes; vertical wheel still scrolls the page
    stage.addEventListener(
      "wheel",
      (event) => {
        if (openIndex >= 0 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        event.preventDefault();
        if (event.timeStamp < wheelLock) return;
        wheelAcc += event.deltaX;
        if (Math.abs(wheelAcc) > 40) {
          goTo(index + Math.sign(wheelAcc));
          wheelAcc = 0;
          wheelLock = event.timeStamp + 380;
        }
      },
      { passive: false }
    );

    stage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") goTo(index + 1);
      else if (event.key === "ArrowLeft") goTo(index - 1);
      else if (event.key === "Home") goTo(0);
      else if (event.key === "End") goTo(total - 1);
      else if (event.key === "Enter" || event.key === " ") openProject(frontIndex);
      else return;
      event.preventDefault();
    });

    stage.addEventListener("click", (event) => {
      if (suppressClick) return;
      const card = event.target.closest(".cyl-card");
      if (card) openProject(cards.indexOf(card));
    });

    /* --- expand: FLIP from the card's box into the dialog --- */
    function flipFrom(from, to) {
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      return `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    }

    function setBackgroundInert(on) {
      if (on) {
        background = Array.from(doc.body.children).filter(
          (el) => el !== cylModal && el.tagName !== "SCRIPT"
        );
      }
      background.forEach((el) => {
        el.inert = on;
      });
    }

    function openProject(i) {
      if (i < 0 || openIndex >= 0 || animating) return;
      const card = cards[i];
      const from = card.getBoundingClientRect();
      openIndex = i;
      goTo(i); // slides it to the centre behind the dialog, where closing lands

      const detail = card.cloneNode(true);
      detail.className = card.classList.contains("bento-balancio") ? "cyl-detail is-balancio" : "cyl-detail";
      detail.removeAttribute("style");
      detail.removeAttribute("aria-label");
      detail.removeAttribute("data-title");
      detail.querySelectorAll("a").forEach((link) => {
        link.removeAttribute("tabindex");
        link.removeAttribute("aria-hidden");
      });
      const heading = detail.querySelector("h3");
      if (heading) heading.id = "project-dialog-title";
      content.replaceChildren(detail);
      content.scrollTop = 0;

      const gutter = window.innerWidth - root.clientWidth;
      setBackgroundInert(true);
      doc.body.classList.add("is-locked");
      if (gutter > 0) doc.body.style.paddingRight = `${gutter}px`;
      cylModal.hidden = false;
      void cylModal.offsetWidth;
      cylModal.classList.add("is-open");
      section.classList.add("is-expanded");
      closeButton.focus({ preventScroll: true });

      if (reduceMotion.matches) {
        card.classList.add("is-lifted");
        return;
      }

      animating = true;
      const to = panel.getBoundingClientRect();
      const lifted = window.setTimeout(() => card.classList.add("is-lifted"), 90);
      const flight = panel.animate(
        [
          { transform: flipFrom(from, to), opacity: 0, offset: 0 },
          { opacity: 1, offset: 0.18 },
          { transform: "none", opacity: 1, offset: 1 },
        ],
        { duration: 700, easing: easeOut }
      );
      content.animate(
        [
          { opacity: 0, transform: "translateY(16px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 440, delay: 250, easing: easeOut, fill: "backwards" }
      );
      const done = () => {
        animating = false;
      };
      flight.onfinish = done;
      flight.oncancel = () => {
        window.clearTimeout(lifted);
        done();
      };
    }

    function closeProject() {
      if (openIndex < 0 || animating) return;
      const card = cards[openIndex];

      const finish = () => {
        cylModal.hidden = true;
        panel.getAnimations().forEach((anim) => anim.cancel());
        content.getAnimations().forEach((anim) => anim.cancel());
        content.replaceChildren();
        card.classList.remove("is-lifted");
        setBackgroundInert(false);
        doc.body.classList.remove("is-locked");
        doc.body.style.paddingRight = "";
        openIndex = -1;
        animating = false;
        stage.focus({ preventScroll: true });
      };

      cylModal.classList.remove("is-open");

      if (reduceMotion.matches) {
        section.classList.remove("is-expanded");
        pos = target;
        render();
        finish();
        return;
      }

      // Land where the card will be once the slider has come forward:
      // measure with the recede switched off, then let it transition back.
      pos = target;
      render();
      scene.style.transition = "none";
      section.classList.remove("is-expanded");
      const landing = card.getBoundingClientRect();
      section.classList.add("is-expanded");
      void scene.offsetWidth;
      scene.style.transition = "";
      section.classList.remove("is-expanded");

      animating = true;
      const from = panel.getBoundingClientRect();
      content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" });
      window.setTimeout(() => card.classList.remove("is-lifted"), 330);
      const flight = panel.animate(
        [
          { transform: "none", opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.62 },
          { transform: flipFrom(landing, from), opacity: 0, offset: 1 },
        ],
        { duration: 560, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
      );
      flight.onfinish = finish;
      flight.oncancel = finish;
    }

    cylModal.addEventListener("click", (event) => {
      if (event.target.closest("[data-cyl-close]")) closeProject();
    });

    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && openIndex >= 0) closeProject();
    });

    window.addEventListener("resize", measure);
    measure();
  }

  /* -------------------------------------------------------
     Single scroll loop
     ------------------------------------------------------- */
  let scrollFrame = 0;

  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      updateHeader();
      updateRoute();
      updateSpy();
      updateReel();
      scrollFrame = 0;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    setParallax();
    onScroll();
  });
  window.addEventListener("load", onScroll);

  /* -------------------------------------------------------
     Copy page link + year
     ------------------------------------------------------- */
  const copyButton = doc.getElementById("copy-link");
  const copyLabel = doc.getElementById("copy-link-label");
  const copyStatus = doc.getElementById("copy-status");
  let copyTimer = 0;

  function announceCopy(message) {
    if (copyStatus) copyStatus.textContent = message;
    if (!copyLabel) return;
    copyLabel.textContent = message;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyLabel.textContent = "Copy page link";
    }, 2200);
  }

  async function copyPageLink() {
    const url = window.location.href;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = doc.createElement("textarea");
        field.value = url;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.top = "-1000px";
        doc.body.appendChild(field);
        field.select();
        const copied = doc.execCommand("copy");
        doc.body.removeChild(field);
        if (!copied) throw new Error("copy failed");
      }
      announceCopy("Link copied");
    } catch (error) {
      announceCopy("Copy failed — copy the URL bar");
    }
  }

  if (copyButton) copyButton.addEventListener("click", copyPageLink);

  const year = doc.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* -------------------------------------------------------
     Re-evaluate motion preferences
     ------------------------------------------------------- */
  const handleMotionChange = () => {
    setParallax();
    if (reduceMotion.matches) {
      revealItems.forEach((item) => item.classList.add("visible"));
      finishTerminal();
    }
    onScroll();
  };

  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", handleMotionChange);
  } else if (typeof reduceMotion.addListener === "function") {
    reduceMotion.addListener(handleMotionChange);
  }

  resetParallax();
  onScroll();
})();
