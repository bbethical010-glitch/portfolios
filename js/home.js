import { Spring, springLoop } from "./motion.js";
import {
  EASE,
  entrance,
  finePointer,
  motionQuery,
  ready,
  releaseEntrance,
  reveals,
  scroller,
  withMotion,
} from "./shared.js";

const root = document.documentElement;
const hero = document.querySelector(".hero");
// The wide composition, where the layers line up exactly and the spotlight runs
const composition = matchMedia(
  "(min-width: 1024px) and (min-aspect-ratio: 5/4)",
);
const pad = (value) => String(value).padStart(2, "0");

/* ------------------------------ Swipe selector ------------------------------ */

const selector = document.querySelector(".swipe-selector");
const stage = document.querySelector("#card-stage");
const cards = [...stage.querySelectorAll(".swipe-card")];
const copies = [...document.querySelectorAll("[data-project-copy]")];
const status = document.querySelector("#selector-status");
const swipeCount = document.querySelector("[data-swipe-count]");
let current = 0;
let changing = false;
let animation;
let drag;

function render(restoreFocus = false, announce = false) {
  cards.forEach((card, index) => {
    const offset = (index - current + cards.length) % cards.length;
    card.dataset.index = String(offset);
    card.dataset.cursor = "Drag";
    card.inert = offset !== 0;
    card.tabIndex = offset === 0 ? 0 : -1;
    card.style.removeProperty("transform");
    card.style.removeProperty("opacity");
    copies[index].hidden = index !== current;
  });
  if (swipeCount) swipeCount.textContent = pad(current + 1);
  if (restoreFocus) cards[current].focus({ preventScroll: true });
  if (announce) status.textContent = cards[current].getAttribute("aria-label");
  changing = false;
}

function change(direction, exitDirection = direction) {
  if (changing || cards.length < 2) return;
  changing = true;
  const card = cards[current];
  const restoreFocus = card.contains(document.activeElement);
  const finish = () => {
    current = (current + direction + cards.length) % cards.length;
    render(restoreFocus, true);
    if (window.gsap && !motionQuery.matches)
      window.gsap.from(
        cards[current].querySelectorAll(".swipe-card__body > *"),
        {
          y: 14,
          opacity: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: EASE,
        },
      );
  };
  if (window.gsap && !motionQuery.matches) {
    // Reused DOM nodes can retain GSAP's previous transform cache after a lap.
    animation = window.gsap.fromTo(
      card,
      { x: 0, y: 0, rotation: 0, opacity: 1 },
      {
        x: exitDirection * Math.max(stage.clientWidth, 400),
        rotation: exitDirection * 15,
        opacity: 0,
        duration: 0.3,
        ease: "power3.in",
        onComplete: finish,
      },
    );
  } else finish();
}

function resetDrag() {
  if (!drag) return;
  const { card, pointerId } = drag;
  drag = undefined;
  if (card.hasPointerCapture(pointerId)) card.releasePointerCapture(pointerId);
  card.style.removeProperty("transform");
}

cards.forEach((card) => {
  card.addEventListener("pointerdown", (event) => {
    // Interactive descendants keep their native click/activation behavior.
    if (
      changing ||
      card.inert ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.target.closest("a, button, input, select, textarea")
    )
      return;
    drag = { card, pointerId: event.pointerId, x: event.clientX, moved: 0 };
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.moved = event.clientX - drag.x;
    card.style.transform = `translate(${drag.moved}px, ${Math.abs(drag.moved) * 0.04}px) rotate(${drag.moved / 25}deg)`;
  });
  card.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const moved = drag.moved;
    resetDrag();
    if (Math.abs(moved) > 80) change(moved < 0 ? 1 : -1, Math.sign(moved));
  });
  card.addEventListener("pointercancel", resetDrag);
  card.addEventListener("lostpointercapture", resetDrag);
});

document
  .querySelector("#previous-card")
  .addEventListener("click", () => change(-1));
document.querySelector("#next-card").addEventListener("click", () => change(1));
selector.addEventListener("keydown", (event) => {
  if (
    !["ArrowLeft", "ArrowRight"].includes(event.key) ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  event.preventDefault();
  if (!event.repeat) change(event.key === "ArrowLeft" ? -1 : 1);
});

function updatePreference() {
  const hadFocus = selector.contains(document.activeElement);
  animation?.kill();
  resetDrag();
  render();
  selector.hidden = motionQuery.matches;
  if (motionQuery.matches && hadFocus)
    document.querySelector(".project-grid__card").focus();
}
updatePreference();
motionQuery.addEventListener("change", updatePreference);

/* ------------------------------ Hero state ------------------------------ */

// Whether the hero's entrance has begun; the books and the spotlight wait for it.
let started = false;
const startQueue = [];
const onStart = (callback) =>
  started ? callback() : startQueue.push(callback);
function start() {
  if (started) return;
  started = true;
  startQueue.splice(0).forEach((callback) => callback());
}

// Whether the hero is on screen in a visible tab; the self-running books hold while it isn't.
let heroOnScreen = true;
const screenListeners = [];
{
  let intersecting = true;
  const update = () => {
    const next = intersecting && !document.hidden;
    if (next === heroOnScreen) return;
    heroOnScreen = next;
    screenListeners.forEach((listener) => listener(next));
  };
  new IntersectionObserver(([entry]) => {
    intersecting = entry.isIntersecting;
    update();
  }).observe(hero);
  document.addEventListener("visibilitychange", update);
}

/**
 * Splitting the name into letters drops the font's kerning between them, so each
 * pair's kerning is measured once the font has loaded and given back as a margin;
 * the settled name then matches the unsplit spotlight twin exactly.
 */
function restoreKerning() {
  const context = document.createElement("canvas").getContext("2d");
  if (!context || !document.fonts) return;
  document.fonts.ready.then(() =>
    hero.querySelectorAll(".hero-name .name-line").forEach((line) => {
      const style = getComputedStyle(line);
      context.font = `${style.fontWeight} 100px ${style.fontFamily}`;
      const masks = [...line.querySelectorAll(".char-mask")];
      const text = masks.map((mask) => mask.textContent).join("");
      const width = (value) => context.measureText(value).width;
      masks.forEach((mask, index) => {
        const next = text[index + 1];
        const kerning = next
          ? (width(text[index] + next) - width(text[index]) - width(next)) / 100
          : 0;
        mask.style.marginRight = kerning ? `${kerning}em` : "";
      });
    }),
  );
}

/* ------------------------------ The ink splash ------------------------------ */

/**
 * The opening scene on a page of ink. The name is drawn in outline as if on a
 * proof, a circle of light sweeps in and floods the letters solid, then the light
 * opens from the centre into a hole onto the hero. It never takes the pointer,
 * and any key or press skips straight to the opening.
 */
function runSplash(onOpen) {
  const gsap = window.gsap;
  try {
    sessionStorage.setItem("pp-splash", "1");
  } catch {}
  const [first, last] = hero
    .querySelector(".hero-name .sr-only")
    .textContent.toUpperCase()
    .split(" ");
  const roles = [
    ...hero.querySelectorAll(".hero-intro__roles > span:not([aria-hidden])"),
  ]
    .map((role) => role.textContent)
    .join(" <span>/</span> ");
  const lines = `<text x="500" y="160" font-size="176" letter-spacing="0.02em" style="fill: var(--accent)">${first}</text><text x="500" y="328" font-size="176" letter-spacing="0.02em" style="fill: #f6f4f0">${last}</text>`;
  const element = document.createElement("div");
  element.className = "splash";
  element.setAttribute("aria-hidden", "true");
  element.innerHTML = `<div class="splash__top"><p>${roles}</p></div><div class="splash__stage"><svg class="splash__name" viewBox="0 0 1000 360"><defs><clipPath id="splash-wipe"><rect class="splash__wipe" x="0" y="0" width="0" height="360"/></clipPath><clipPath id="splash-flood"><circle class="splash__flood" cx="-260" cy="180" r="70"/></clipPath></defs><g clip-path="url(#splash-wipe)" filter="url(#ink-outline)" text-anchor="middle">${lines}</g><g clip-path="url(#splash-flood)" text-anchor="middle">${lines}</g></svg></div>`;
  const top = element.querySelector(".splash__top");
  top.style.opacity = "0";
  const hole = { r: 0 };
  const setMask = () => {
    const mask = `radial-gradient(circle ${hole.r}px at 50% 50%, transparent ${Math.max(0, hole.r - 1)}px, #000 ${hole.r}px)`;
    element.style.maskImage = mask;
    element.style.webkitMaskImage = mask;
  };
  setMask();
  document.body.append(element);
  scroller.stop();
  const previous = root.style.overflow;
  root.style.overflow = "hidden";
  let opened = false;
  let timer;
  let trace;
  const open = () => {
    if (opened) return;
    opened = true;
    clearTimeout(timer);
    window.removeEventListener("keydown", open);
    window.removeEventListener("pointerdown", open);
    onOpen();
    // Grows until the hole passes the screen's corners
    gsap.to(hole, {
      r: Math.hypot(innerWidth, innerHeight) / 2 + 24,
      duration: 0.85,
      ease: "power4.inOut",
      onUpdate: setMask,
      onComplete: () => {
        trace?.kill();
        element.remove();
        root.style.overflow = previous;
        scroller.start();
      },
    });
  };
  window.addEventListener("keydown", open);
  window.addEventListener("pointerdown", open);
  // Waits for the display font so the outlines trace the real letters, but never longer than 1.2s.
  Promise.race([
    document.fonts?.ready ?? Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 1200)),
  ]).then(() => {
    if (opened) return;
    trace = gsap
      .timeline()
      .to(top, { opacity: 1, duration: 0.8 }, 0.2)
      .to(
        element.querySelector(".splash__wipe"),
        { attr: { width: 1000 }, duration: 0.75, ease: EASE },
        0.1,
      )
      .to(
        element.querySelector(".splash__flood"),
        { attr: { cx: 500, r: 760 }, duration: 0.65, ease: "power4.inOut" },
        0.7,
      );
    timer = setTimeout(open, 1400);
  });
}

/* ------------------------------ Hero entrance ------------------------------ */

/**
 * The hero's entrance: the letters of PRATHAM rise from below, PANDEY drops in from
 * above right to left, the portrait is revealed from its bottom edge, then the
 * books, the introduction (each line wiped in like writing) and the social links.
 */
function heroTimeline() {
  const written = {
    hidden: { opacity: 0, yPercent: 45, clipPath: "inset(0% 0% 100% 0%)" },
    shown: { opacity: 1, yPercent: 0, clipPath: "inset(-20% -5% -35% -5%)" },
  };
  const caption = hero.querySelector(".book-caption__row:not([hidden])");
  return entrance((timeline) =>
    timeline
      .from(
        hero.querySelectorAll(".hero-name__first .char"),
        { yPercent: 115, duration: 1.05, stagger: 0.055 },
        0.1,
      )
      .from(
        hero.querySelectorAll(".hero-name__last .char"),
        {
          yPercent: -115,
          duration: 1.05,
          stagger: { each: 0.055, from: "end" },
        },
        0.25,
      )
      .fromTo(
        hero.querySelector(".hero-layer--base .hero-portrait"),
        {
          clipPath: "inset(100% 0% 0% 0%)",
          scale: 1.06,
          transformOrigin: "50% 100%",
        },
        { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.3 },
        0.4,
      )
      .fromTo(
        hero.querySelector(".book-frame"),
        { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.05 },
        0.6,
      )
      .from(
        hero.querySelector(".book-slot:not([hidden])"),
        { yPercent: 18, opacity: 0, duration: 1.1 },
        0.95,
      )
      .from(
        caption.querySelector(".book-label"),
        { opacity: 0, x: -12, duration: 0.8 },
        1.05,
      )
      .from(
        caption.querySelector(".book-topics"),
        { opacity: 0, duration: 0.8 },
        1.2,
      )
      .fromTo(
        caption.querySelector(".book-arrow"),
        { scale: 0, rotation: -90 },
        { scale: 1, rotation: 0, duration: 0.7 },
        1.3,
      )
      .fromTo(
        hero.querySelectorAll(
          ".hero-intro__roles, .hero-intro__headline > span",
        ),
        written.hidden,
        { ...written.shown, duration: 1, stagger: 0.09 },
        0.8,
      )
      .fromTo(
        hero.querySelector(".hero-intro__rule"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9 },
        1.25,
      )
      .from(
        hero.querySelector(".hero-intro__description"),
        { opacity: 0, y: 10, duration: 0.9 },
        1.35,
      )
      .from(
        hero.querySelectorAll(".hero-socials > li"),
        { opacity: 0, y: 8, duration: 0.8, stagger: 0.07 },
        1.15,
      ),
  );
}

/* ------------------------------ Depth and spotlight ------------------------------ */

/**
 * With a mouse, the portrait and the name drift apart for depth, and an ink
 * spotlight follows the cursor: inside it the name and portrait are swapped for
 * outlined type and an ink-and-accent duotone, like a light passed over a proof.
 */
function heroDepth() {
  const depth = { stiffness: 50, damping: 18, mass: 0.9 };
  const spot = { stiffness: 380, damping: 36, mass: 0.6 };
  const dx = new Spring(0, depth);
  const dy = new Spring(0, depth);
  const sx = new Spring(0, spot);
  const sy = new Spring(0, spot);
  const sr = new Spring(0, { stiffness: 120, damping: 22, mass: 1 });
  const canvas = hero.querySelector(".hero-canvas");
  const firsts = hero.querySelectorAll(".name-line--first");
  const lasts = hero.querySelectorAll(".name-line--last");
  const pictures = hero.querySelectorAll(".hero-figure picture");
  const draw = () => {
    firsts.forEach(
      (line) =>
        (line.style.translate = `${-dx.value * 6}px ${-dy.value * 2.4}px`),
    );
    lasts.forEach(
      (line) =>
        (line.style.translate = `${-dx.value * 9}px ${-dy.value * 2.7}px`),
    );
    // The portrait moves sideways only, so its cut-off bottom edge never lifts off the hero's bottom edge
    pictures.forEach(
      (picture) => (picture.style.translate = `${dx.value * 14}px 0px`),
    );
    canvas.style.setProperty("--spot-x", `${sx.value}px`);
    canvas.style.setProperty("--spot-y", `${sy.value}px`);
    canvas.style.setProperty("--spot-r", `${Math.max(0, sr.value)}px`);
  };
  const kick = springLoop([dx, dy, sx, sy, sr], draw);
  let ready = false;
  let open = false;
  onStart(() => setTimeout(() => (ready = true), 2100));
  const active = () => finePointer.matches && !motionQuery.matches;
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !active()) return;
    dx.set((event.clientX / innerWidth) * 2 - 1);
    dy.set((event.clientY / innerHeight) * 2 - 1);
    if (ready && composition.matches) {
      hero.classList.add("spot-on");
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (!open) {
        open = true;
        // Fully closed, it is placed under the cursor first so it opens there instead of gliding over
        if (sr.value < 1) {
          sx.jump(x);
          sy.jump(y);
        }
        sr.set(145);
      }
      sx.set(x);
      sy.set(y);
    }
    kick();
  });
  hero.addEventListener("pointerleave", () => {
    dx.set(0);
    dy.set(0);
    open = false;
    sr.set(0);
    kick();
  });
  motionQuery.addEventListener("change", () => {
    [dx, dy, sr].forEach((spring) => spring.jump(0));
    draw();
  });
}

/* ------------------------------ The books ------------------------------ */

/**
 * The projects as hardcovers, one at a time. The book turns toward a mouse and its
 * cover lifts on hover. A click opens it where it stands: it turns to face the
 * reader, the cover swings over to the chapter and the first page shows the
 * project's opening. A second click closes it and the next book slides in; on
 * their own the books move on every few seconds, holding while hovered or open.
 */
function featuredBooks() {
  const figure = hero.querySelector(".hero-book");
  const frame = figure.querySelector(".book-frame");
  const shadow = frame.querySelector(".book-shadow");
  const slots = [...frame.querySelectorAll(".book-slot")];
  const captions = [...figure.querySelectorAll("[data-caption]")];
  const live = figure.querySelector("[data-book-live]");
  const read = (slot, selector) =>
    slot.querySelector(selector).textContent.replace(/\s+/g, " ").trim();
  const books = slots.map((slot) => ({
    book: slot.querySelector(".book-3d"),
    cover: slot.querySelector(".book-cover"),
    name: read(slot, ".book-spine"),
    chapter: read(slot, ".book-chapter"),
    title: read(slot, ".book-inside-title").replace(/\.$/, ""),
    text: read(slot, ".book-page-text"),
  }));
  const CYCLE = 3200;
  const turn = { stiffness: 160, damping: 20, mass: 0.7 };
  // Opening is slower and heavier than the hover turn, like a real cover swinging over
  const px = new Spring(0, turn);
  const py = new Spring(0, turn);
  const peek = new Spring(0, turn);
  const openness = new Spring(0, { stiffness: 90, damping: 17, mass: 0.9 });
  const reduced = () => motionQuery.matches;
  let index = 0;
  let open = false;
  let hovered = false;
  let swapTimer;

  const draw = () => {
    const o = openness.value;
    // Closed, the book rests turned so its spine shows and follows the cursor; open, it faces forward
    const rotateY = (-24 + px.value * 14) * (1 - o) + px.value * 3 * o;
    const rotateX = (6 - py.value * 7) * (1 - o) - py.value * 2 * o;
    const transform = `translateX(${o * 50}%) scale(${1 + o * 0.2}) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    const cover = `rotateY(${-Math.max(peek.value * 34, o * 178)}deg)`;
    books.forEach((item) => {
      item.book.style.transform = transform;
      item.cover.style.transform = cover;
    });
    shadow.style.transform = `scaleX(${1 + o * 1.1})`;
  };
  const kick = springLoop([px, py, peek, openness], draw);
  draw();

  const label = () => {
    const { name } = books[index];
    frame.setAttribute(
      "aria-label",
      open ? `Close ${name} and show the next project` : `Open ${name}`,
    );
    frame.setAttribute("aria-expanded", String(open));
    frame.dataset.cursor = open ? "Close" : "Open";
  };
  label();

  // Holds the slideshow's wait while it should not run, keeping how long the book had been shown
  let cycleTimer = 0;
  let cycleStart = 0;
  let waited = 0;
  const canCycle = () =>
    started && !hovered && !open && !reduced() && heroOnScreen;
  const pause = () => {
    if (!cycleTimer) return;
    clearTimeout(cycleTimer);
    cycleTimer = 0;
    waited += performance.now() - cycleStart;
  };
  const schedule = () => {
    if (cycleTimer || !canCycle()) return;
    cycleStart = performance.now();
    cycleTimer = setTimeout(
      () => {
        cycleTimer = 0;
        waited = 0;
        show((index + 1) % books.length);
        schedule();
      },
      Math.max(0, CYCLE - waited),
    );
  };

  // A carousel: the book glides out to the left while the next glides in from the right
  function show(next) {
    const gsap = window.gsap;
    const leaving = slots[index];
    const arriving = slots[next];
    const caption = captions[next];
    captions[index].hidden = true;
    caption.hidden = false;
    arriving.hidden = false;
    if (gsap && !reduced()) {
      gsap.killTweensOf(slots);
      slots.forEach((slot) => {
        if (slot !== leaving && slot !== arriving) slot.hidden = true;
      });
      gsap.fromTo(
        arriving,
        { xPercent: 100, yPercent: 0, opacity: 1 },
        { xPercent: 0, duration: 0.9, ease: "power2.inOut" },
      );
      gsap.fromTo(
        leaving,
        { xPercent: 0 },
        {
          xPercent: -100,
          duration: 0.9,
          ease: "power2.inOut",
          onComplete: () => {
            leaving.hidden = slots[index] !== leaving;
            gsap.set(leaving, { xPercent: 0 });
          },
        },
      );
      gsap.fromTo(
        caption.children,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: EASE,
          clearProps: "opacity,transform",
        },
      );
    } else leaving.hidden = true;
    index = next;
    label();
  }

  frame.addEventListener("click", () => {
    peek.set(0);
    clearTimeout(swapTimer);
    if (!open) {
      open = true;
      pause();
      waited = 0;
      openness.set(1);
      if (reduced()) openness.jump(1);
      const item = books[index];
      live.textContent = `${item.name}. ${item.chapter}: ${item.title}. ${item.text}`;
    } else {
      open = false;
      openness.set(0);
      if (reduced()) openness.jump(0);
      live.textContent = "";
      // Once the cover has shut, the next book takes its place
      swapTimer = setTimeout(
        () => {
          show((index + 1) % books.length);
          schedule();
        },
        reduced() ? 0 : 650,
      );
    }
    label();
    draw();
    kick();
  });

  // Escape closes the open book without moving on.
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !open) return;
    open = false;
    openness.set(0);
    live.textContent = "";
    label();
    kick();
    schedule();
  });

  frame.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = true;
    pause();
    waited = 0;
    if (finePointer.matches && !reduced() && !open) peek.set(1);
    kick();
  });
  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !finePointer.matches || reduced())
      return;
    const rect = frame.getBoundingClientRect();
    px.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    py.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
    kick();
  });
  frame.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = false;
    px.set(0);
    py.set(0);
    peek.set(0);
    kick();
    schedule();
  });

  screenListeners.push((visible) => (visible ? schedule() : pause()));
  motionQuery.addEventListener("change", () =>
    reduced() ? pause() : schedule(),
  );
  onStart(schedule);
}

/* ------------------------------ The note to tomorrow ------------------------------ */

// Tomorrow's date as the postmark shows it
const tomorrowLabel = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/**
 * Each note is typed onto the sheet like a typewriter, the stamp presses once it is
 * finished, and the sheet is packed into an envelope, sealed and postmarked for
 * tomorrow; then a fresh sheet arrives with the next note. It starts when it first
 * scrolls into view and holds while off screen. Under reduced motion it rests, written.
 */
function tomorrowLetter() {
  const inner = document.querySelector("[data-letter]");
  if (!inner) return;
  const { messages } = JSON.parse(inner.dataset.letter);
  const sheet = inner.querySelector(".letter-sheet");
  const envelope = inner.querySelector(".letter-envelope-view");
  const text = inner.querySelector("[data-letter-text]");
  const count = inner.querySelector("[data-letter-count]");
  const stamp = inner.querySelector(".letter-stamp");
  inner
    .querySelectorAll("[data-letter-date]")
    .forEach((element) => (element.textContent = tomorrowLabel()));
  if (motionQuery.matches) return;

  // One pausable step at a time, so a hidden tab or an off-screen letter picks up where it left off
  let timer = 0;
  let due = 0;
  let remaining = 0;
  let pending = null;
  let running = false;
  const resume = () => {
    if (!running || !pending || timer) return;
    due = performance.now() + remaining;
    timer = setTimeout(() => {
      timer = 0;
      const step = pending;
      pending = null;
      step();
    }, remaining);
  };
  const pause = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    remaining = Math.max(0, due - performance.now());
  };
  const after = (ms, step) => {
    pending = step;
    remaining = ms;
    resume();
  };

  let index = 0;
  let typed = 0;
  const begin = () => {
    typed = 0;
    text.textContent = "";
    count.textContent = pad(index + 1);
    stamp.classList.remove("is-ready", "is-pressed");
    inner.classList.add("is-typing");
    type();
  };
  const type = () => {
    const message = messages[index];
    if (typed < message.length) {
      const previous = message[typed - 1] ?? "";
      after(75 + (/[,.:]/.test(previous) ? 360 : 0), () => {
        typed += 1;
        text.textContent = message.slice(0, typed);
        type();
      });
      return;
    }
    inner.classList.remove("is-typing");
    stamp.classList.add("is-ready");
    after(1400, () => {
      stamp.classList.add("is-pressed");
      after(800, seal);
    });
  };
  const seal = () => {
    sheet.classList.add("is-leaving");
    after(600, () => {
      sheet.hidden = true;
      sheet.classList.remove("is-leaving");
      envelope.hidden = false;
      envelope.classList.add("is-sealing");
      after(4800, () => {
        envelope.classList.add("is-leaving");
        after(900, () => {
          envelope.hidden = true;
          envelope.classList.remove("is-leaving", "is-sealing");
          index = (index + 1) % messages.length;
          sheet.hidden = false;
          sheet.classList.add("is-arriving");
          sheet.addEventListener(
            "animationend",
            () => sheet.classList.remove("is-arriving"),
            { once: true },
          );
          begin();
        });
      });
    });
  };

  // An empty sheet and a blinking caret wait until the letter is first seen.
  text.parentElement.replaceChildren(
    text,
    inner.querySelector(".letter-caret"),
  );
  text.textContent = "";
  stamp.classList.remove("is-ready");
  inner.classList.add("is-typing");
  let begun = false;
  let visible = false;
  const update = () => {
    running = visible && !document.hidden;
    if (running && !begun) {
      begun = true;
      after(500, begin);
    }
    if (running) resume();
    else pause();
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      update();
    },
    { threshold: 0.35 },
  ).observe(inner);
  document.addEventListener("visibilitychange", update);
}

/* ------------------------------ Project index preview ------------------------------ */

// A cover that follows the cursor over the project index, tilting with its speed.
function projectPreview() {
  const section = document.querySelector("#projects");
  const preview = section.querySelector(".project-preview");
  const previews = [...preview.querySelectorAll("[data-preview-card]")];
  const follow = { stiffness: 150, damping: 20, mass: 0.8 };
  const x = new Spring(0, follow);
  const y = new Spring(0, follow);
  const kick = springLoop([x, y], () => {
    const tilt = Math.max(-12, Math.min(12, x.velocity / 120));
    preview.style.transform = `translate3d(${x.value + 36}px, ${y.value - 150}px, 0) rotate(${tilt}deg)`;
  });
  let shown = false;
  const active = () => finePointer.matches && !motionQuery.matches;
  section.querySelectorAll(".project-grid__card").forEach((card) => {
    card.dataset.cursor = "View";
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || !active()) return;
      if (!shown) {
        x.jump(event.clientX);
        y.jump(event.clientY);
        shown = true;
      }
      section.classList.add("has-preview");
      previews.forEach((item) =>
        item.classList.toggle(
          "is-active",
          item.dataset.previewCard === card.dataset.preview,
        ),
      );
      kick();
    });
  });
  section.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    x.set(event.clientX);
    y.set(event.clientY);
    kick();
  });
  section
    .querySelector(".project-grid")
    .addEventListener("pointerleave", () => {
      previews.forEach((item) => item.classList.remove("is-active"));
      shown = false;
    });
}

/* ------------------------------ Start ------------------------------ */

restoreKerning();
heroDepth();
featuredBooks();
tomorrowLetter();
projectPreview();

ready(() => {
  if (!window.gsap || !window.ScrollTrigger || motionQuery.matches) {
    releaseEntrance();
    start();
    return;
  }
  withMotion(() => {
    const timeline = heroTimeline();
    const play = () => {
      timeline.play();
      start();
    };
    // The splash is appended before the ink cover lifts, so the hero never flashes first.
    if (root.classList.contains("is-splash")) runSplash(play);
    else play();
    releaseEntrance();
    reveals();
  });
});
