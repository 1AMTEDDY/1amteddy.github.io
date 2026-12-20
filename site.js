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
      if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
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
