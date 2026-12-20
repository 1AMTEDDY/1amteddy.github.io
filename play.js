// Use the same contour field on the page and in the movable relief map.
const field = document.createElement("canvas");
field.setAttribute("aria-hidden", "true");
document.querySelector(".hero").prepend(field);
const terrain = document.querySelector("#terrain");
const map = terrain.querySelector("canvas");
const compass = document.querySelector("#compass");
const peak = { x: 0.56, y: 0.48 };
const bound = (n) => Math.max(0.1, Math.min(0.9, n));

function contours(canvas) {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return;
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const toy = canvas === map;
  ctx.strokeStyle = getComputedStyle(compass).getPropertyValue("--link");
  const x = w * (toy ? peak.x : 0.03);
  const y = h * (toy ? peak.y : 0.69);
  const size = Math.max(w, h);
  // Nested rings interpolate between the summit and a fixed, uneven base.
  for (let i = 1; i <= (toy ? 28 : 60); i++) {
    const radius = (i * size) / (toy ? 50 : 72);
    const shift = toy ? i / 28 : 0;
    ctx.beginPath();
    for (let j = 0; j < 240; j++) {
      const a = (j * Math.PI) / 120;
      const r =
        radius *
        (1 +
          0.13 * Math.sin(3 * a + i * 0.055) +
          0.075 * Math.cos(5 * a - i * 0.08) +
          0.028 * Math.sin(9 * a + i * 0.04));
      const dx = r * Math.cos(a);
      const dy = r * Math.sin(a);
      ctx.lineTo(x + (w / 2 - x) * shift + dx + 0.17 * dy, y + (h / 2 - y) * shift + dy * 0.86);
    }
    ctx.closePath();
    ctx.globalAlpha = i % 5 === 0 ? 0.95 : 0.55;
    ctx.lineWidth = i % 5 === 0 ? 1.3 : 0.8;
    ctx.stroke();
  }
  if (!toy) {
    // Repeat the relief on the opposite margin of the sheet.
    ctx.globalAlpha = 1;
    ctx.clearRect(w / 2, 0, w / 2, h);
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
    ctx.drawImage(canvas, 0, 0, canvas.width / 2, canvas.height, 0, 0, w / 2, h);
  }
  if (toy) {
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    terrain.querySelector("output").textContent =
      "Summit position · " + Math.round(peak.x * 100) + "% across, " + Math.round(peak.y * 100) + "% down";
  }
}
const observe = new ResizeObserver((entries) => entries.forEach((e) => contours(e.target)));
observe.observe(field);
observe.observe(map);
new MutationObserver(() => contours(field)).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
});
compass.hidden = false;
compass.onclick = () => {
  terrain.showModal();
  map.focus();
};
function moveSummit(e) {
  const rect = map.getBoundingClientRect();
  peak.x = bound((e.clientX - rect.left) / rect.width);
  peak.y = bound((e.clientY - rect.top) / rect.height);
  contours(map);
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId);
  moveSummit(e);
};
map.onpointermove = (e) => {
  if (map.hasPointerCapture(e.pointerId)) moveSummit(e);
};
map.onkeydown = (e) => {
  const delta = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }[e.key];
  if (!delta) return;
  e.preventDefault();
  peak.x = bound(peak.x + delta[0] * 0.04);
  peak.y = bound(peak.y + delta[1] * 0.04);
  contours(map);
};

// A local simulation. Each button advances one server by one step.
const deployment = document.querySelector("#deployment");
const play = document.querySelector("#play");
const reset = document.querySelector("#reset");
const states = ["Drain v1", "Upgrade to v2", "Bring v2 online", "v2 online"];
const servers = [0, 0, 0];
const controls = servers.map((_, i) => {
  const button = document.createElement("button");
  document.querySelector("#servers").append(button);
  button.onclick = () => {
    servers[i]++;
    drawServers();
    if (button.disabled) (controls.find((b) => !b.disabled) || reset).focus();
  };
  return button;
});
function drawServers() {
  const online = servers.filter((s) => s === 0 || s === 3).length;
  const won = servers.every((s) => s === 3);
  controls.forEach((button, i) => {
    button.textContent = "Server " + (i + 1) + " · " + states[servers[i]];
    button.disabled = online < 2 || servers[i] === 3;
  });
  deployment.querySelector("output").textContent = won
    ? "All three on v2. Zero downtime!"
    : online < 2
      ? "Outage! Only one server is online. Finish one upgrade before draining the next."
      : online + " of 3 serving traffic";
}
reset.onclick = () => {
  servers.fill(0);
  drawServers();
  controls[0].focus();
};
play.hidden = false;
play.onclick = () => {
  drawServers();
  deployment.showModal();
};

// Let each object move briefly as it comes into view, then settle.
if ("IntersectionObserver" in window) {
  const toys = new IntersectionObserver((entries) => {
    for (const entry of entries) entry.target.classList.toggle("drift", entry.isIntersecting);
  });
  document.querySelectorAll(".toy").forEach((button) => toys.observe(button));
}
const byId = (id) => document.getElementById(id);
function openToy(id, target, onOpen) {
  const button = byId(id);
  button.hidden = false;
  button.onclick = () => {
    byId(target).showModal();
    onOpen();
  };
}

const viewer = byId("viewer");
document.querySelectorAll(".preview").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const img = viewer.querySelector("img");
    img.src = link.href;
    img.alt = link.querySelector("img").alt;
    byId("viewer-title").textContent = img.alt;
    viewer.showModal();
  });
});

const articles = [...document.querySelectorAll(".posts a")];
function surprise() {
  const target = byId("pick");
  const options = articles.filter((a) => a.href !== target.href);
  const chosen = options[Math.floor(Math.random() * options.length)] || articles[0];
  target.href = chosen.href;
  target.textContent = chosen.querySelector("span").textContent;
}
openToy("plane", "reading", surprise);
byId("again").onclick = surprise;

const money = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});
function calculator(button, id, calculate) {
  const dialog = byId(id);
  const update = () => {
    const values = [...dialog.querySelectorAll("input")].map((input) => input.valueAsNumber);
    dialog.querySelector("output").textContent = calculate(...values);
  };
  dialog.oninput = update;
  openToy(button, id, update);
}
calculator("coin", "savings", (amount, months) => {
  byId("amount").textContent = money.format(amount);
  byId("months").textContent = months;
  return "Total saved · " + money.format(amount * months);
});
calculator("sun", "solar", (kwh, watts) => {
  byId("capacity").textContent = kwh + " kWh";
  byId("watts").textContent = watts + " W";
  const minutes = Math.round((kwh * 900 * 60) / watts);
  return "Estimated runtime · " + Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
});

const command = byId("command");
const promptInput = command.querySelector("input");
openToy("shell", "console", () => promptInput.focus());
command.onsubmit = (e) => {
  e.preventDefault();
  const responses = new Map([
    ["whoami", "Peterson Nwoko, platform engineer, CTO and geographer in Lagos."],
    ["stack", "AWS, Azure, Kubernetes, Terraform, Python and Go."],
    ["date", new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" }) + " · Lagos"],
    ["help", "Available commands: whoami, stack, date, solar, clear."],
    ["solar", "Look for a little sun in About me."],
    ["clear", ""],
  ]);
  byId("console").querySelector("output").textContent =
    responses.get(promptInput.value.trim().toLowerCase()) ?? "Unknown command. Try help.";
  promptInput.value = "";
  promptInput.focus();
};
