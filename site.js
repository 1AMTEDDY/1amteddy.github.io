const root = document.documentElement;
const theme = document.querySelector("#theme");
const preferLight = matchMedia("(prefers-color-scheme: light)");
const themes = ["dark", "light", "system"];
let mode = "dark";
try {
  const saved = localStorage.getItem("theme");
  if (themes.includes(saved)) mode = saved;
} catch {}
function applyTheme() {
  root.dataset.theme = mode === "system" ? (preferLight.matches ? "light" : "dark") : mode;
  theme.dataset.mode = mode;
  theme.title = "Theme: " + mode + ". Switch to " + themes[(themes.indexOf(mode) + 1) % themes.length];
  theme.setAttribute("aria-label", theme.title);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}
applyTheme();
theme.hidden = false;
theme.onclick = () => {
  mode = themes[(themes.indexOf(mode) + 1) % themes.length];
  try {
    localStorage.setItem("theme", mode);
  } catch {}
  applyTheme();
};
preferLight.addEventListener("change", applyTheme);

const menu = document.querySelector("#menu");
const nav = document.querySelector("#nav");
menu.hidden = false;
function closeMenu() {
  menu.setAttribute("aria-expanded", "false");
}
menu.onclick = () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menu.focus();
  }
});
for (const event of ["click", "focusin"]) {
  document.addEventListener(event, (e) => {
    if (!menu.contains(e.target) && (event === "click" || !nav.contains(e.target))) closeMenu();
  });
}

if (document.querySelector(".hero")) {
  const links = [...nav.querySelectorAll("a")];
  const sections = [...document.querySelectorAll("main section")];
  function currentSection() {
    const current = sections.filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.35).pop();
    links.forEach((link) => {
      if (current && link.hash === "#" + current.id) {
        if (!link.hasAttribute("aria-current")) link.setAttribute("aria-current", "location");
      } else link.removeAttribute("aria-current");
    });
  }
  currentSection();
  window.addEventListener("scroll", currentSection, { passive: true });
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
  });
  const update = () => (document.querySelector("#clock").textContent = time.format(new Date()));
  update();
  setInterval(update, 10000);

  const views = document.querySelector("#views");
  views.hidden = false;
  views.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    document.querySelector("#gallery").hidden = button.dataset.view !== "gallery";
    document.querySelector("#dbtable").hidden = button.dataset.view !== "table";
    views.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === button));
  };
}

// A translucent lens follows pointer, keyboard focus and the current section.
const lens = document.createElement("span");
lens.className = "nav-lens";
lens.setAttribute("aria-hidden", "true");
nav.append(lens);
function alignLens() {
  const link =
    nav.querySelector("a:focus-visible") ||
    nav.querySelector("a:hover") ||
    nav.querySelector("[aria-current]");
  lens.style.opacity = link ? 1 : 0;
  if (!link) return;
  lens.style.width = link.offsetWidth + 24 + "px";
  lens.style.transform = "translateX(" + (link.offsetLeft - 12) + "px)";
}
for (const event of ["pointerover", "pointerleave", "focusin", "focusout"]) {
  nav.addEventListener(event, () => requestAnimationFrame(alignLens));
}
new ResizeObserver(alignLens).observe(nav);
new MutationObserver(alignLens).observe(nav, {
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-current"],
});
alignLens();

const motion = matchMedia("(prefers-reduced-motion: no-preference)");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (motion.matches) entry.target.classList.add("revealed");
      }
    },
    { rootMargin: "0px 0px -4% 0px" },
  );
  document
    .querySelectorAll(".sec h2,.work article,.spk,.exp > li,.posts > li,.aws,.about,.contact,.tp h1")
    .forEach((el) => observer.observe(el));
}
document.querySelectorAll(".work article,.spk,.mailcard,.aws,.hero").forEach((el) => {
  const hero = el.classList.contains("hero");
  if (!hero) el.classList.add("spotlight");
  el.addEventListener("pointermove", (e) => {
    if (!motion.matches || e.pointerType !== "mouse") return;
    const box = el.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    if (hero) {
      el.style.setProperty("--dx", (x / box.width - 1) * 18 + "px");
      el.style.setProperty("--dy", (y / box.height - 0.5) * 18 + "px");
    } else {
      el.style.setProperty("--px", x + "px");
      el.style.setProperty("--py", y + "px");
    }
  });
  if (hero)
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--dx");
      el.style.removeProperty("--dy");
    });
});
