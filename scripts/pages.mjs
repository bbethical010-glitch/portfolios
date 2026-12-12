import { SITE_CONFIG as cfg } from "../js/config.js";

const e = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const projectPath = (root, slug) => `${root}projects/${slug}/index.html`;
const external = (label, url, className = "") =>
  url
    ? `<a class="${className}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`
    : "";
const heading = (first, second) =>
  `<h2 class="section-heading"><span class="line"><span>${e(first)}</span></span><span class="line"><span>${e(second)}</span></span></h2>`;
const ticker = (text) =>
  `<div class="ticker" aria-hidden="true"><div class="ticker__run">${`<span>${e(text)}</span><i>✶</i>`.repeat(6)}</div></div>`;
const badge = (project) =>
  `<span class="status-badge ${project.released ? "" : "is-progress"}">${e(project.status)}</span>`;

// Lucide's arrow paths, drawn inline so the buttons need no icon font.
const ARROWS = {
  right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "up-right": '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
};
const arrow = (icon, className) =>
  `<svg class="cta__arrow ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ARROWS[icon]}</svg>`;
export const mark = (icon = "right", extra = "") =>
  `<span class="cta__mark ${icon === "up-right" ? "cta--diagonal" : ""} ${extra}" aria-hidden="true">${arrow(icon, "cta__arrow--out")}${arrow(icon, "cta__arrow--in")}</span>`;

/**
 * The site's one button: an outlined pill with an accent disc. On hover, ink floods
 * the pill from the disc and the arrow swaps for a fresh one.
 */
function cta(
  label,
  href,
  { icon = "right", className = "", external: ext = false } = {},
) {
  return `<a class="cta ${icon === "up-right" ? "cta--diagonal" : ""} ${className}" href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="cta__label">${e(label)}</span>${mark(icon)}</a>`;
}

// Each project's pastel cover illustration, shared by the hero books and the project cards.
const COVER_ART = {
  capsule: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><circle cx="74" cy="58" r="9" fill="#fbf0c9"/><g fill="${c.spine}" opacity="0.55"><circle cx="20" cy="66" r="1.6"/><circle cx="30" cy="124" r="1.6"/><circle cx="84" cy="122" r="1.6"/><circle cx="58" cy="70" r="1.2"/></g><g transform="rotate(-28 50 96)"><path d="M50 82H34a14 14 0 0 0 0 28h16Z" fill="${c.spine}"/><path d="M50 82h16a14 14 0 0 1 0 28H50Z" fill="#fff8dd"/><rect x="30" y="87" width="14" height="3" rx="1.5" fill="#fff" opacity="0.45"/></g>`,
  cloud: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><g fill="none" stroke="${c.spine}" stroke-linecap="round" stroke-width="2.6"><path d="M36 74a20 20 0 0 1 28 0" opacity="0.35"/><path d="M41 80a12 12 0 0 1 18 0" opacity="0.65"/></g><circle cx="50" cy="86" r="2.4" fill="${c.spine}"/><rect x="35" y="94" width="30" height="45" rx="6" fill="#f3f8ff" stroke="#9dbcea" stroke-width="2"/><rect x="41" y="102" width="18" height="2.4" rx="1.2" fill="#9dbcea"/><rect x="41" y="108" width="12" height="2.4" rx="1.2" fill="#c3d6f3"/><rect x="0" y="128" width="100" height="11" fill="#bcd2f3"/>`,
  convert: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><rect x="14" y="84" width="24" height="24" rx="4" fill="${c.spine}"/><path d="M45 96h12m-5-6 6 6-6 6" fill="none" stroke="${c.spine}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="76" cy="96" r="13" fill="#c2b2f1"/><circle cx="76" cy="96" r="5" fill="#f4f0ff"/><rect x="0" y="122" width="100" height="17" fill="#d3c8f1"/>`,
};
export const coverArt = (
  project,
  viewBox = "0 0 100 139",
  className = "cover-art",
  fit = "xMidYMid slice",
) =>
  `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${COVER_ART[project.book.art](project.book.colors)}</svg>`;

export function picture(
  image,
  alt,
  root,
  manifest,
  {
    lazy = true,
    sizes = "(max-width: 420px) 76vw, 320px",
    className = "",
  } = {},
) {
  const meta = manifest[image];
  if (!meta?.sources.length)
    throw new Error(`Run npm run images: missing image metadata for ${image}`);
  return `<picture><source type="image/webp" srcset="${meta.sources.map((source) => `${root}${source.src} ${source.width}w`).join(", ")}" sizes="${e(sizes)}"><img ${className ? `class="${className}"` : ""} src="${root}${image}" alt="${e(alt)}" width="${meta.width}" height="${meta.height}" loading="${lazy ? "lazy" : "eager"}" ${lazy ? "" : 'fetchpriority="high"'} decoding="async"></picture>`;
}

/**
 * The ink filters, applied in CSS by id. ink-duotone maps the portrait's brightness
 * from ink through a warm dark grey and the accent to the page colour. ink-outline
 * keeps only a 2px band inside each letter's silhouette, so overlapping contours
 * inside a letter never draw extra lines.
 */
const INK_FILTERS = `<svg class="ink-filters" width="0" height="0" aria-hidden="true" focusable="false"><filter id="ink-duotone" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0.090 0.25 1 0.965"/><feFuncG type="table" tableValues="0.078 0.215 0.282 0.957"/><feFuncB type="table" tableValues="0.071 0.195 0.161 0.941"/></feComponentTransfer></filter><filter id="ink-outline"><feMorphology in="SourceAlpha" operator="erode" radius="2" result="inside"/><feComposite in="SourceGraphic" in2="inside" operator="out"/></filter></svg>`;

// A label that rolls up on hover to reveal a fresh copy of itself from below.
const roll = (label) =>
  `<span class="roll"><span>${e(label)}</span><span aria-hidden="true">${e(label)}</span></span>`;

export function shell({
  title,
  description,
  root,
  body,
  script = "shared",
  styles = [],
  theme = "",
  canonical = "",
  socialImage = "",
  page = "",
}) {
  const links = {
    left: [
      [`${root}index.html#projects`, "Work", true],
      [`${root}about/index.html`, "About", true],
    ],
    right: [
      [cfg.person.github, "GitHub", false, true],
      [`mailto:${cfg.person.email}`, "Contact", false],
    ],
  };
  const navLink = ([href, label, transition, ext]) =>
    `<li data-enter="nav"><a class="nav-link" ${transition ? "data-transition" : ""} href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${roll(label)}</a></li>`;
  const menuLinks = [...links.left, ...links.right]
    .map(
      ([href, label, transition, ext], i) =>
        `<a ${transition ? "data-transition" : ""} href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}><small>0${i + 1}</small><span>${e(label)}</span></a>`,
    )
    .join("");
  const socials = ["github", "linkedin", "instagram"]
    .map((key) =>
      external(
        { github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram" }[key],
        cfg.person[key],
        "ink-link",
      ),
    )
    .join('<span aria-hidden="true">/</span>');
  return `<!doctype html><html lang="en" ${page === "home" ? "data-splash" : ""}><head>
    <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${e(description)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="website">
    <meta name="theme-color" content="#f6f4f0">
    ${canonical ? `<link rel="canonical" href="${e(canonical)}"><meta property="og:url" content="${e(canonical)}">` : ""}
    ${socialImage ? `<meta property="og:image" content="${e(socialImage)}">` : ""}
    <title>${e(title)}</title><link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
    <script>
      // Entrance states hide their elements only once JavaScript has taken over, and never for long:
      // the scripts release them as soon as they run, and this timer releases them regardless.
      (() => {
        const root = document.documentElement;
        root.classList.add("js");
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const states = ["is-entering"];
        try {
          if (sessionStorage.getItem("pp-curtain")) states.push("is-arriving");
          sessionStorage.removeItem("pp-curtain");
          if (root.hasAttribute("data-splash") && !sessionStorage.getItem("pp-splash")) states.push("is-splash");
        } catch {}
        root.classList.add(...states);
        setTimeout(() => root.classList.remove(...states), 2500);
      })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@500;700;800;900&display=swap" rel="stylesheet">
    ${["tokens", "themes", "pages", ...styles].map((name) => `<link rel="stylesheet" href="${root}css/${name}.css">`).join("")}
  </head><body ${theme ? `data-theme="${e(theme)}"` : ""} ${page ? `data-page="${e(page)}"` : ""}>
    <!-- Generated by scripts/build.mjs. Edit scripts/pages.mjs or js/config.js. -->
    <a class="skip-link" href="#main">Skip to content</a>
    ${INK_FILTERS}
    <header class="shell-header"><nav class="header-bar" aria-label="Primary">
      <p class="header-status" data-enter="fade"><span class="header-status__dot" aria-hidden="true"></span>${e(cfg.hero.status.label)}<span class="header-status__sep" aria-hidden="true">·</span><span>${e(cfg.hero.status.detail)}</span></p>
      <a class="header-name" href="${root}index.html" aria-label="${e(cfg.person.name)}, home"><span data-enter="rise">${e(cfg.person.name.split(" ")[0])}</span></a>
      <div class="header-links"><ul class="nav-left">${links.left.map(navLink).join("")}</ul><ul class="nav-right">${links.right.map(navLink).join("")}</ul></div>
      <button class="menu-button cta" data-enter="nav" type="button" aria-expanded="false" aria-controls="site-menu" hidden><span class="cta__label">Menu</span><span class="cta__mark" aria-hidden="true"><i></i></span></button>
    </nav></header>
    <main id="main" tabindex="-1">${body}</main>
    <footer class="footer">
      <div class="footer__top"><div><p class="eyebrow">Say hello</p><p class="footer__headline">Open to internship opportunities.</p></div>${cta(cfg.person.email, `mailto:${cfg.person.email}`, { icon: "up-right", className: "footer__cta" })}</div>
      <div class="footer__right">${socials}</div>
      <div class="footer__mark" aria-hidden="true">${[...cfg.person.name.toUpperCase()].map((letter) => (letter === " " ? "<i></i>" : `<span>${letter}</span>`)).join("")}</div>
      <div class="footer__lower"><span>© <span data-year>2026</span> ${e(cfg.person.name)}</span><span>Designed and built by hand in India</span></div>
    </footer>
    <dialog class="menu-overlay" id="site-menu" aria-labelledby="menu-title"><div class="menu-overlay__top"><h2 id="menu-title">Site menu</h2><button class="menu-close" type="button" autofocus>Close <span aria-hidden="true">×</span></button></div><nav class="menu-links" aria-label="Site menu">${menuLinks}</nav><div class="menu-social">${socials}</div></dialog>
    <script src="${root}js/gsap.min.js" defer></script><script src="${root}js/ScrollTrigger.min.js" defer></script><script src="${root}js/lenis.min.js" defer></script><script type="module" src="${root}js/${script}.js"></script>
  </body></html>`;
}

// A word set letter by letter, each inside a mask that hugs the capitals.
const maskedWord = (word) =>
  [...word]
    .map(
      (letter) =>
        `<span class="char-mask"><span class="char">${e(letter)}</span></span>`,
    )
    .join("");

/** The code-built hardcover for one project: back, page edges, spine, first page and a hinged cover. */
function book(project, index) {
  const { book: b } = project;
  return `<span class="book-slot" data-book="${index}" ${index ? "hidden" : ""}><span class="book-3d" style="--cover:${b.colors.cover};--cover-type:${b.colors.type};--spine:${b.colors.spine};--cover-size:${b.size}cqh"><span class="book-back"></span><span class="book-edge"></span><span class="book-spine"><span>${e(project.name)}</span></span><span class="book-page"><span class="book-page-text">${e(project.overview.split(". ")[0])}.</span><span class="book-folio">${project.index}</span></span><span class="book-hinge"><span class="book-cover"><span class="book-cover-front">${coverArt(project, "0 0 100 139", "book-art")}<span class="book-title">${b.lines.map((line) => `<span>${e(line)}</span>`).join("")}</span><span class="book-byline"><span>${e(cfg.person.name)}</span><span>${project.index}</span></span></span><span class="book-cover-inside"><span class="book-chapter">Chapter ${project.index}</span><span class="book-inside-title">${e(b.chapterTitle)}</span><span class="book-inside-status">${e(project.status)}</span></span></span></span></span></span>`;
}

function featuredBooks() {
  const books = cfg.projects.map(book).join("");
  const captions = cfg.projects
    .map(
      (p, i) =>
        `<span class="book-caption__row" data-caption="${i}" ${i ? "hidden" : ""}><span class="book-label">Case study ${p.index}</span><span class="book-topics">${p.stack
          .slice(0, 2)
          .map((item) => e(item))
          .join(
            '<span aria-hidden="true"> / </span>',
          )}</span><a class="book-arrow" data-transition href="${projectPath("", p.slug)}" aria-label="Read the ${e(p.name)} case study">${mark("up-right")}</a></span>`,
    )
    .join("");
  return `<figure class="hero-book" data-enter="book" aria-label="Featured projects"><button type="button" class="book-frame" aria-expanded="false" aria-label="Open ${e(cfg.projects[0].name)}"><span class="book-stage" aria-hidden="true"><span class="book-shadow"></span>${books}</span></button><p class="sr-only" aria-live="polite" data-book-live></p><figcaption class="book-caption">${captions}</figcaption></figure>`;
}

/** A note to tomorrow that writes itself; without JavaScript the first note simply rests, written. */
function letterPad() {
  const l = cfg.letter;
  const pad = (n) => String(n).padStart(2, "0");
  return `<section class="letter" aria-label="${e(l.eyebrow)}" data-reveal><p class="sr-only">${e(`${l.greeting} ${l.messages.join(" ")}`)}</p><div class="letter__inner" aria-hidden="true" data-letter='${e(JSON.stringify({ messages: l.messages }))}'>
    <div class="letter-sheet"><p class="letter-eyebrow">${e(l.eyebrow)}</p><span class="letter-stamp is-ready">${e(l.stamp)}</span><p class="letter-greeting">${e(l.greeting)}</p><p class="letter-field"><span data-letter-text>${e(l.messages[0])}</span><span class="letter-caret"></span></p><p class="letter-meta">${e(l.counter)} <span data-letter-count>${pad(1)}</span> / ${pad(l.messages.length)}</p></div>
    <div class="letter-envelope-view" hidden><p class="letter-eyebrow">${e(l.sealing)} · <span data-letter-date>${e(l.postmark)}</span></p><span class="envelope"><span class="envelope-letter"></span><span class="envelope-side envelope-left"></span><span class="envelope-side envelope-right"></span><span class="envelope-bottom"></span><span class="envelope-flap"><span class="envelope-flap-shape"></span></span><span class="wax-seal">${e(l.seal)}</span><span class="postmark"><span>${e(l.postmark)}</span><span class="postmark-date" data-letter-date></span></span></span></div>
  </div></section>`;
}

function hero(manifest) {
  const { hero: h } = cfg;
  const [first, last] = cfg.person.name.toUpperCase().split(" ");
  const portrait = (className, alt, lazy) =>
    picture("assets/images/pratham-cutout.png", alt, "", manifest, {
      lazy,
      sizes: "(min-width: 1024px) 512px, 60vw",
      className,
    });
  const socials = ["github", "linkedin", "instagram"]
    .map(
      (key, i) =>
        `${i ? '<li aria-hidden="true" class="hero-socials__sep">/</li>' : ""}<li>${external({ github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram" }[key], cfg.person[key], "ink-link")}</li>`,
    )
    .join("");
  return `<section class="hero" aria-labelledby="hero-title">
    
    <div class="hero-stage"><div class="hero-canvas">
      <div class="hero-figure">
        <div class="hero-layer hero-layer--name hero-layer--base"><h1 id="hero-title" class="hero-name"><span class="sr-only">${e(cfg.person.name)}</span><span class="name-line name-line--first hero-name__first" aria-hidden="true">${maskedWord(first)}</span><span class="name-line name-line--last hero-name__last" aria-hidden="true">${maskedWord(last)}</span></h1></div>
        <div class="hero-layer hero-layer--name hero-layer--ink" aria-hidden="true"><div class="hero-name-ink"><span class="name-line name-line--first ink-first">${e(first)}</span><span class="name-line name-line--last ink-last">${e(last)}</span></div></div>
        <div class="hero-layer hero-layer--portrait hero-layer--base" data-enter="portrait">${portrait("hero-portrait", "Pratham Pandey in a dark suit and sunglasses", false)}</div>
        <div class="hero-layer hero-layer--portrait hero-layer--ink" aria-hidden="true">${portrait("hero-portrait ink-portrait", "", true)}</div>
        <p class="hero-figure__caption" aria-hidden="true">${e(cfg.person.name)} / 2026</p>
      </div>
      <div class="hero-intro">
        <p class="hero-intro__roles" data-enter="write">${h.roles.map((role, i) => `${i ? '<span aria-hidden="true">/</span>' : ""}<span>${e(role)}</span>`).join("")}</p>
        <h2 class="hero-intro__headline">${h.headline.map((line) => `<span data-enter="write">${e(line)}</span>`).join("")}</h2>
        <hr class="hero-intro__rule" data-enter="rule">
        <p class="hero-intro__description" data-enter="fade-up">${e(h.description)}</p>
      </div>
      ${featuredBooks()}
      <ul class="hero-socials" aria-label="Social links" data-enter="socials">${socials}</ul>
    </div></div>
  </section>`;
}

export function home(manifest) {
  const cards = cfg.projects
    .map(
      (p, index) =>
        `<article class="swipe-card" data-index="${index}" data-slug="${p.slug}" aria-label="${e(p.name)}, ${index + 1} of ${cfg.projects.length}" aria-roledescription="slide" tabindex="${index ? -1 : 0}" ${index ? "inert" : ""} style="--project-accent:${p.accent};--cover:${p.book.colors.cover};--cover-type:${p.book.colors.type}"><div class="swipe-card__art">${coverArt(p, "0 52 100 87", "cover-art", "xMaxYMax meet")}<span class="swipe-card__title">${p.book.lines.map((line) => `<span>${e(line)}</span>`).join("")}</span><small>${e(p.platform)}</small></div><div class="swipe-card__body"><h3>${e(p.name)}</h3>${badge(p)}<p>${e(p.tagline)}</p><a data-transition class="editorial-link" href="${projectPath("", p.slug)}">Read the case study</a></div></article>`,
    )
    .join("");
  const copies = cfg.projects
    .map(
      (p, index) =>
        `<div data-project-copy="${p.slug}" ${index ? "hidden" : ""}><span class="eyebrow">Now reading / ${p.index}</span><h3>${e(p.name)}</h3><p>${e(p.overview)}</p><span class="byline">${e(p.role)}</span></div>`,
    )
    .join("");
  const grid = cfg.projects
    .map(
      (p) =>
        `<a data-transition class="project-grid__card" href="${projectPath("", p.slug)}" data-preview="${p.slug}" style="--project-accent:${p.accent};--cover:${p.book.colors.cover}"><span class="project-grid__index">${p.index}</span><div class="project-grid__art">${coverArt(p, "0 52 100 74")}</div><div class="project-grid__text"><h3>${e(p.name)}</h3><p>${e(p.tagline)}</p></div><span class="project-grid__meta"><span>${e(p.status)}</span><span>${e(p.platform)}</span></span>${mark("up-right", "project-grid__arrow")}</a>`,
    )
    .join("");
  const previews = cfg.projects
    .map(
      (p) =>
        `<span class="project-preview__card" data-preview-card="${p.slug}">${coverArt(p)}<span class="project-preview__title" style="color:${p.book.colors.type}">${p.book.lines.map((line) => `<span>${e(line)}</span>`).join("")}</span></span>`,
    )
    .join("");
  const skills = [
    ["Mobile product interfaces", "Flutter / Compose / Capacitor"],
    ["Frontend systems", "React / TypeScript / Vite"],
    ["Media processing", "FFmpegKit"],
    ["Backend services", "FastAPI / Ktor / Dio"],
    ["Edge platform", "Cloudflare Pages / D1 / R2"],
    ["P2P transport", "WebRTC / WebSockets"],
    ["State & local data", "Riverpod / Hive"],
    ["Product & systems thinking", "Architecture / implementation plans"],
  ];
  return `${hero(manifest)}
    ${ticker("Student builder ✶ India ✶ Open to internships ✶ Apps / backends / videos / business models")}
    <section class="section home-bio" id="about"><div class="home-bio__copy"><span class="eyebrow">About / 01</span>${heading("Curious on", "purpose.")}<div class="bio-copy"><p class="dropcap" data-reveal>I’m a first-semester BCom student who builds apps, backends, videos, and business models alongside coursework.</p><p data-reveal>I like taking an idea seriously enough to understand its interface, its system, and the real constraints behind it.</p>${cta("More about my approach", "about/index.html", { className: "bio-copy__cta" }).replace('class="cta', 'data-transition class="cta')}</div></div>${letterPad()}</section>
    ${banner("Selected work / 02", "Selected work")}
    <section class="section swipe-selector" aria-label="Project selector" aria-roledescription="carousel" hidden><div class="selector-wrap"><div><p class="eyebrow" id="selector-help">Drag a card, use the arrow buttons, or press left and right arrow keys.</p><div id="card-stage" class="card-stage" aria-describedby="selector-help">${cards}</div><div class="swipe-controls"><button id="previous-card" type="button" aria-label="Previous project">${arrow("right", "swipe-controls__prev")}</button><button id="next-card" type="button" aria-label="Next project">${arrow("right", "")}</button><span class="swipe-controls__count" aria-hidden="true"><b data-swipe-count>01</b> / 0${cfg.projects.length}</span></div><p id="selector-status" class="sr-only" role="status" aria-atomic="true"></p></div><aside id="selector-copy" class="selector-copy">${copies}</aside></div></section>
    <section class="section section-rule" id="projects" aria-labelledby="projects-title"><div class="section-intro"><h2 class="eyebrow" id="projects-title">All projects / Index</h2><p class="section-intro__note">${cfg.projects.length} case studies, each with its system model.</p></div><div id="project-grid" class="project-grid">${grid}</div><span class="project-preview" aria-hidden="true">${previews}</span></section>
    ${banner("Tools / 03", "Tools index")}
    <section class="section skills"><h2 class="eyebrow">Skills from the documented builds</h2><ul class="skills-index">${skills.map(([label, stack], i) => `<li data-reveal><b>${String(i + 1).padStart(2, "0")}</b>${label}<span>${stack}</span></li>`).join("")}</ul></section>`;
}

/** A giant marquee that drifts with the scroll; the label is the real heading. */
function banner(label, text) {
  const run = `<span>${e(text)}</span><i aria-hidden="true">✶</i><span class="is-outline">${e(text)}</span><i aria-hidden="true">✶</i>`;
  return `<section class="display-banner"><h2 class="display-banner__label">${e(label)}</h2><div class="marquee" aria-hidden="true"><div class="marquee__track">${run.repeat(3)}</div></div></section>`;
}

export function about(manifest) {
  const principles = [
    [
      "Start with the experience.",
      "Whether it is a meme app, a storage node, or a converter, the aim is a focused interaction that makes sense quickly.",
    ],
    [
      "Read the system too.",
      "I work beyond the interface by learning the architecture, flows, services, storage, and deployment assumptions that make a product work.",
    ],
    [
      "Build while studying.",
      "Coursework and practical work are part of the same practice: learn the foundations, then test ideas in real projects.",
    ],
  ];
  return `<section class="project-hero about-hero"><div class="project-hero__inner"><span class="eyebrow" data-enter="fade">About / Pratham Pandey</span><h1 class="split-title">${["Built from", "curiosity."].map((line) => `<span class="line"><span data-enter="line">${e(line)}</span></span>`).join("")}</h1><p class="project-hero__tagline" data-enter="fade-up">A first-semester BCom student learning business while making things that need both a point of view and a working system.</p></div></section>${ticker("Apps ✶ backends ✶ videos ✶ business models ✶ open to internships")}<section class="section about-page"><div><p class="about-page__lead" data-reveal>I care about useful constraints: what a user needs, what a device can do, and what a product needs to become real.</p><figure class="about-portrait" data-parallax>${picture("assets/images/pratham-2.jpg", "Pratham Pandey at Fatehpur Sikri in a yellow patterned shirt", "../", manifest, { sizes: "(max-width: 820px) calc(100vw - 40px), 640px" })}<figcaption>Pratham Pandey / 2026</figcaption></figure></div><div class="principles">${principles.map(([title, text], i) => `<article class="principle" data-reveal><b>0${i + 1}</b><div><h2>${title}</h2><p>${text}</p></div></article>`).join("")}</div></section><section class="section section-rule about-cta"><span class="eyebrow">Now looking for</span>${heading("An internship", "with room to build.")}<a class="button cta" href="mailto:${e(cfg.person.email)}"><span class="cta__label">Email Pratham</span>${mark("up-right")}</a></section>`;
}

function architecture(arch) {
  const positions = [
    { x: 18, y: 28 },
    { x: 287, y: 28 },
    { x: 287, y: 218 },
    { x: 18, y: 218 },
  ];
  const nodeMap = new Map(
    arch.nodes.map((node, index) => [
      node.id,
      { ...node, ...positions[index] },
    ]),
  );
  const wires = arch.edges
    .map(([from, to, label]) => {
      const a = nodeMap.get(from),
        b = nodeMap.get(to);
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const scale = 1 / Math.max(Math.abs(dx) / 107.5, Math.abs(dy) / 37);
      return `<path class="arch-wire" d="M ${a.x + 107.5 + dx * scale} ${a.y + 37 + dy * scale} L ${b.x + 107.5 - dx * scale} ${b.y + 37 - dy * scale}" marker-end="url(#arch-arrow)"><title>${e(label)}</title></path>`;
    })
    .join("");
  const nodes = arch.nodes
    .map(
      (node, i) =>
        `<g class="arch-node-group" data-node="${node.id}" transform="translate(${positions[i].x}, ${positions[i].y})" aria-label="${e(node.name)}"><g class="arch-node-visual"><rect class="arch-node-box" width="215" height="74" rx="8"></rect><text class="arch-node-tag" x="12" y="20">${e(node.tag)}</text><text class="arch-node-title" x="12" y="42">${e(node.name)}</text><text class="arch-node-sub" x="12" y="58">${e(node.tech)}</text></g></g>`,
    )
    .join("");
  const details = arch.nodes
    .map(
      (node) =>
        `<article class="arch-hud" id="detail-${node.id}" data-detail="${node.id}"><div class="arch-hud__header"><span class="arch-hud__tag">${e(node.tag)}</span><h4 class="arch-hud__name">${e(node.name)}</h4><span class="arch-hud__tech">${e(node.tech)}</span></div><p class="arch-hud__desc">${e(node.desc)}</p><div class="arch-hud__meta-grid"><div class="arch-meta-item"><span>Interface</span><b>${e(node.protocol)}</b></div><div class="arch-meta-item"><span>Design</span><b>${e(node.behavior)}</b></div></div><div class="arch-console-log"><p><span class="log-prompt">Example event:</span> ${e(node.log.replace(/^Example: /, ""))}</p></div></article>`,
    )
    .join("");
  return `<div class="arch-console" id="arch-console" data-reveal><div class="arch-topbar"><div class="arch-badge-group"><span class="arch-spec-pill">${e(arch.specId)}</span><span class="arch-status">ILLUSTRATIVE MODEL</span></div><div class="arch-controls" hidden><div class="arch-views-nav" aria-label="Architecture views">${[
    ["schematic", "Topology"],
    ["pipeline", "Pipeline"],
    ["highlights", "Decisions"],
  ]
    .map(
      ([view, label]) =>
        `<button type="button" class="arch-tab-btn" id="tab-${view}" data-view="${view}">${label}</button>`,
    )
    .join("")}</div></div></div>
    <p class="arch-disclaimer">A documented system model. Walkthroughs are illustrative; they do not contact or verify a live service.</p>
    <section class="arch-view-panel" id="view-schematic"><h3 class="arch-panel-title">Topology</h3><div class="arch-workbench"><div class="arch-canvas-wrap"><div class="arch-diagram-scroll" tabindex="0" role="region" aria-label="System diagram. Scroll horizontally on smaller screens."><svg class="arch-svg-stage" viewBox="0 0 520 320" role="group" aria-label="System components"><defs><marker id="arch-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"></path></marker></defs>${wires}${nodes}</svg></div><ul class="arch-connections">${arch.edges.map(([from, to, label]) => `<li><b>${e(nodeMap.get(from).name)} → ${e(nodeMap.get(to).name)}</b>: ${e(label)}</li>`).join("")}</ul></div><div class="arch-details">${details}</div></div><p id="node-status" class="sr-only" role="status" aria-atomic="true"></p></section>
    <section class="arch-view-panel" id="view-pipeline"><h3 class="arch-panel-title">Pipeline</h3><div class="arch-pipeline-wrap">${arch.pipeline.map((step) => `<div class="arch-pipeline-step"><b>${step.step}</b><h4>${e(step.name)}</h4><p>${e(step.desc)}</p></div>`).join("")}</div></section>
    <section class="arch-view-panel" id="view-highlights"><h3 class="arch-panel-title">Decisions</h3><div class="arch-highlights-wrap">${arch.highlights.map((item) => `<div class="arch-highlight-card"><span>${e(item.label)}</span><p>${e(item.value)}</p></div>`).join("")}</div></section>
    <div class="arch-demo" hidden><label for="flow-path">Example path</label><select id="flow-path">${arch.flows.map((flow) => `<option value="${flow.steps.join(",")}">${e(flow.name)}</option>`).join("")}</select><button type="button" class="arch-sim-btn" id="run-sim-btn">Show example flow</button><p id="flow-status" role="status" aria-atomic="true"></p></div>
  </div>`;
}

export function projectPage(project, next, manifest) {
  const root = "../../";
  const facts = [
    ["Role", project.role],
    ["Platform", project.platform],
    ["Stack", project.stack.slice(0, 2).join(" + ")],
    ["Timeframe", project.timeframe],
    ["Status", project.status],
  ];
  const screens = project.gallery
    .map((item, i) => {
      const label = typeof item === "string" ? item : item.label;
      return `<article class="screen">${item.image ? `<div class="screen__media">${picture(item.image, `${label} screenshot`, root, manifest)}</div><div class="screen__label"><span>0${i + 1}</span><span>${e(label)}</span></div>` : `<div class="screen__inside"><b>0${i + 1}</b><small>${e(label)}</small><p class="screen__placeholder">Interface concept<br>Screenshot pending</p></div>`}</article>`;
    })
    .join("");
  const links = [
    project.website && ["Visit website", project.website],
    project.download && ["Get on Google Play", project.download],
    project.instagram && ["Project Instagram", project.instagram],
  ].filter(Boolean);
  return `<section class="project-hero"><div class="project-hero__inner"><div class="project-hero__top" data-enter="fade">${badge(project)}<span class="eyebrow">Case study / ${project.index}</span></div><h1 class="split-title"><span class="line"><span data-enter="line">${e(project.name)}</span></span></h1><p class="project-hero__tagline" data-enter="fade-up">${e(project.tagline)}</p><div class="facts" data-enter="facts">${facts.map(([label, value]) => `<div class="fact"><span class="meta-label">${label}</span><b>${e(value)}</b></div>`).join("")}</div></div></section>${ticker(`${project.name} ✶ ${project.tagline}`)}
    <section class="section case-overview"><div><span class="eyebrow">Overview / 01</span>${heading("The problem,", "the idea.")}</div><div><p data-reveal>${e(project.overview)}</p>${project.note ? `<p class="project-note" data-reveal><strong>Note</strong>${e(project.note)}</p>` : ""}</div></section>
    <section class="section section-rule"><h2 class="eyebrow">Key features / 02</h2><ol class="case-feature-list">${project.features.map((feature, i) => `<li data-reveal><span>0${i + 1}</span>${e(feature)}</li>`).join("")}</ol></section>
    ${banner("Screens / 03", "Screen studies")}<section class="section gallery-outer"><h2 class="eyebrow" id="gallery-title">${project.gallery.some((item) => item.image) ? "Interface studies / Real app screenshots" : "Interface concepts / Screenshots pending"}</h2><p class="gallery-hint" id="gallery-help">Scroll horizontally, swipe, or focus the gallery and use the arrow keys to see every screen.</p><div class="gallery-scroll" tabindex="0" role="region" aria-labelledby="gallery-title" aria-describedby="gallery-help"><div class="case-gallery">${screens}</div></div></section>
    <section class="section section-rule architecture"><div><span class="eyebrow">Architecture / 04</span>${heading("Systems", "with a point.")}<p class="diagram-note" data-reveal>${e(project.architecture.note)}</p></div>${architecture(project.architecture)}</section>
    <section class="section section-rule"><h2 class="eyebrow">Tech stack / 05</h2><div class="stack">${project.stack.map((item) => `<span data-reveal>${e(item)}</span>`).join("")}</div></section>
    <section class="section section-rule"><span class="eyebrow">Links / 06</span>${heading("Take a closer", "look.")}<div class="project-links">${links.map(([label, url]) => `<a class="button cta cta--diagonal" href="${e(url)}" target="_blank" rel="noopener noreferrer"><span class="cta__label">${e(label)}</span>${mark("up-right")}</a>`).join("")}${links.length ? "" : "<p>In development — public links coming soon.</p>"}</div></section>
    <a data-transition class="next-project" href="${projectPath(root, next.slug)}" style="--project-accent:${next.accent}"><small>Next project / ${next.index}</small><span class="next-project__name">${e(next.name)}</span>${mark("up-right", "next-project__mark")}</a>`;
}

export function notFound(base) {
  return `<section class="project-hero not-found"><div class="project-hero__inner"><span class="eyebrow">404 / misplaced type</span><h1 class="split-title"><span class="line"><span data-enter="line">Wrong page.</span></span></h1><p class="project-hero__tagline">The page you asked for is not in this edition.</p><a class="button cta" href="${base}index.html"><span class="cta__label">Back to the front page</span>${mark("right")}</a></div></section>`;
}
