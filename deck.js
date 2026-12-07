import { CORPUS } from "./corpus.mjs";
import { buildIndex, composeExtractive, search } from "./retrieve.mjs";

const CYCLES = [
  {
    id: "fl",
    name: "Florida",
    when: "2026–27",
    subject: "K–12 math",
    title: "The list is already being revised.",
    body: "Florida’s adoption year covers K–12 mathematics and computer science. The math list has been reposted through fall 2026, and the contract pattern districts are using runs 2027–2032. Computer science shares the year and is not a Kiddom core product.",
    points: [
      "Confirm whether Kiddom IM is on the current mathematics list before any nonbrand dollar.",
      "If it is on the list, talk to districts still choosing implementation, with peer proof and professional learning.",
      "If it is not, pause queries about a state-adopted program.",
    ],
  },
  {
    id: "tx",
    name: "Texas",
    when: "IMRA 2026",
    subject: "Math K–12, ELAR K–5",
    title: "Review now. Implementation in 2027–28.",
    body: "Texas IMRA 2026 is in progress for K–12 math and K–5 English and Spanish language arts, plus phonics. Approval is aimed at classrooms in 2027–28. The state board can move the dates. Kiddom’s public Texas proof is two districts and a grading-speed comparison.",
    points: [
      "Committee education and peer proof while the review is open.",
      "A statewide claim waits for the SBOE list, and only for the grades it names.",
      "Science shows up more clearly in the 2027 cycle, for 2028–29. Keep OpenSciEd on that later clock.",
    ],
  },
  {
    id: "ca",
    name: "California",
    when: "ELA follow-up",
    subject: "TK–8 ELA/ELD",
    title: "The decision month depends on which CDE page you trust.",
    body: "California adopts K–8 at the state level and leaves high school mostly local. A K–8 math adoption is already in its implementation years. The ELA/ELD follow-up adds to the 2015 list. One CDE notice pointed at November 2026. Later calendars citing CDE put State Board action in mid-January 2027.",
    points: [
      "Buy against the live CDE schedule. It has already disagreed with itself.",
      "The matching product is EL Education, K–8, after submission status is confirmed.",
      "Grades 9–12 are named districts, not a state buy.",
    ],
  },
  {
    id: "la",
    name: "Louisiana",
    when: "Implementing",
    subject: "K–8 social studies",
    title: "Bayou Bridges is an implementation market.",
    body: "Kiddom and the Core Knowledge Foundation offer Bayou Bridges for Louisiana’s K–8 social studies standards. An August 2025 state note lists grades K and 3–7 as Tier 1. That citation is grade-specific. Parishes adopted it so teachers would stop assembling lessons by hand.",
    points: [
      "Spend on fidelity, professional learning, and neighboring grades or parishes.",
      "Keep the Tier 1 line inside the grades the state actually listed.",
      "This is a poor place to practice a cold national math ad.",
    ],
  },
];

const MARKETS = [
  {
    id: "fl",
    name: "Florida",
    posture: "Confirm the list",
    rule: "Math only, and only if the current FLDOE list includes Kiddom. Then help districts choose implementation for a contract that can run through 2032.",
  },
  {
    id: "tx",
    name: "Texas",
    posture: "Window open, claim closed",
    rule: "Teach the committee while IMRA 2026 is in progress. Two-district grading evidence can travel. “Texas approved” cannot, until the SBOE list says it.",
  },
  {
    id: "ca",
    name: "California",
    posture: "ELA, then verify",
    rule: "Point K–8 ELA spend at EL Education and the follow-up adoption. Recheck the board date. Treat high school as a short list of districts.",
  },
  {
    id: "la",
    name: "Louisiana",
    posture: "Implement",
    rule: "Bayou Bridges spend is customer and expansion: professional learning, unused grades, parishes still assembling their own units.",
  },
  {
    id: "ny",
    name: "NYCPS",
    posture: "Named account",
    rule: "District 7 ELA evidence can open a New York City conversation. It is a district geo, with the AE who owns it, not a radius around the state.",
  },
];

const PHASES = [
  {
    when: "8–19 Dec",
    title: "Audit the lists",
    body: "Florida math, Texas IMRA, California ELA, Louisiana tier notes. Pause any ad that says approved without a current citation.",
  },
  {
    when: "20 Dec–16 Jan",
    title: "Rebuild search",
    body: "One campaign per subject per market that passed the audit. Brand stays separate. One landing page each.",
  },
  {
    when: "17 Jan–13 Feb",
    title: "Open the account list",
    body: "LinkedIn to cabinet titles the field can cover. Meta only for teacher champions inside those districts.",
  },
  {
    when: "From 14 Feb",
    title: "Follow the vote",
    body: "When a target district publishes a board date, concentrate spend in the three weeks before it, then stop.",
  },
];

const PROMPTS = [
  "What should Kiddom do in Florida right now?",
  "Can the ads call the Texas results statewide?",
  "How should Louisiana spend differ from Texas?",
  "Why is a teacher signup the wrong goal?",
  "Who is on the buying committee?",
];

const slides = [...document.querySelectorAll(".slide")];
const track = document.getElementById("track");
const viewport = document.getElementById("viewport");
let index = 0;

function pad(n) {
  return String(n).padStart(2, "0");
}

function go(next) {
  const previous = index;
  index = Math.max(0, Math.min(slides.length - 1, next));
  track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
  slides.forEach((slide, i) => slide.classList.toggle("is-active", i === index));
  document.getElementById("prev").disabled = index === 0;
  document.getElementById("next").disabled = index === slides.length - 1;
  document.getElementById("slide-label").textContent = `${pad(index + 1)} · ${slides[index].dataset.title}`;
  document.getElementById("bar").style.width = `${((index + 1) / slides.length) * 100}%`;
  history.replaceState(null, "", `#${index + 1}`);
  closeMenu();
  if (index === 0 && previous !== 0 && document.body.dataset.theme === "brand") playHero();
}

function buildToc(list, buttons) {
  slides.forEach((slide, i) => {
    if (i === 0 && list.id === "toc") return;
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = buttons ? "jump" : "";
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = pad(i + 1);
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = slide.dataset.title;
    const blurb = document.createElement("span");
    blurb.className = "blurb";
    blurb.textContent = slide.dataset.blurb || "";
    button.append(num, name, blurb);
    button.addEventListener("click", () => go(i));
    li.append(button);
    list.append(li);
  });
}

buildToc(document.getElementById("toc"), false);
buildToc(document.getElementById("menu-list"), true);

function choices(container, items, onPick) {
  items.forEach((item, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice" + (i === 0 ? " on" : "");
    const status = document.createElement("span");
    status.className = "status";
    status.textContent = item.when || item.posture;
    const name = document.createElement("strong");
    name.textContent = item.name;
    const subject = document.createElement("em");
    subject.textContent = item.subject || item.rule.slice(0, 72);
    button.append(status, name);
    if (item.subject) button.append(subject);
    button.addEventListener("click", () => {
      container.querySelectorAll(".choice").forEach((el) => el.classList.remove("on"));
      button.classList.add("on");
      onPick(item);
    });
    container.append(button);
  });
}

function fillCycle(item) {
  const root = document.getElementById("cycle-detail");
  root.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = item.title;
  const body = document.createElement("p");
  body.textContent = item.body;
  const list = document.createElement("ul");
  item.points.forEach((point) => {
    const li = document.createElement("li");
    li.textContent = point;
    list.append(li);
  });
  root.append(title, body, list);
}

function fillMarket(item) {
  const root = document.getElementById("market-detail");
  root.replaceChildren();
  const kicker = document.createElement("p");
  kicker.className = "idx";
  kicker.textContent = item.posture;
  const title = document.createElement("h3");
  title.textContent = item.name;
  const body = document.createElement("p");
  body.textContent = item.rule;
  root.append(kicker, title, body);
}

const cycleRow = document.getElementById("cycles");
const marketRow = document.getElementById("markets");
choices(cycleRow, CYCLES, fillCycle);
choices(marketRow, MARKETS, fillMarket);
fillCycle(CYCLES[0]);
fillMarket(MARKETS[0]);

const phaseRow = document.getElementById("phases");
PHASES.forEach((phase, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "phase" + (i === 0 ? " on" : "");
  const when = document.createElement("span");
  when.className = "when";
  when.textContent = phase.when;
  const title = document.createElement("strong");
  title.textContent = phase.title;
  const body = document.createElement("p");
  body.textContent = phase.body;
  button.append(when, title, body);
  button.addEventListener("click", () => {
    phaseRow.querySelectorAll(".phase").forEach((el) => el.classList.remove("on"));
    button.classList.add("on");
  });
  phaseRow.append(button);
});

function describeLock(value) {
  const reserve = 100 - value;
  if (value < 62) {
    return {
      name: "Loose",
      search: "National queries. The state name is optional.",
      social: "Broad teacher prospecting.",
      reserve: `${reserve}% held for brand search and proof.`,
      risk: "Cost per lead will look efficient. The pipeline will fill with people who cannot buy this year.",
    };
  }
  if (value < 86) {
    return {
      name: "Default",
      search: "Subject plus state, only where the window is open or the list is confirmed.",
      social: "LinkedIn on the account list. Meta only inside those districts.",
      reserve: `${reserve}% held for brand search and proof.`,
      risk: "Volume slows. What remains matches territories that can work it.",
    };
  }
  return {
    name: "Tight",
    search: "Exact match. Confirmed lists and named districts only.",
    social: "Retargeting and champion ads inside open opportunities.",
    reserve: `${reserve}% held for brand search and proof.`,
    risk: "The quietest dashboard, and the cleanest cost per district that can actually adopt.",
  };
}

const lock = document.getElementById("lock");
function paintLock() {
  const value = Number(lock.value);
  const copy = describeLock(value);
  document.getElementById("lock-label").textContent = `${value}%`;
  document.getElementById("lock-name").textContent = copy.name;
  document.getElementById("lock-search").textContent = copy.search;
  document.getElementById("lock-social").textContent = copy.social;
  document.getElementById("lock-reserve").textContent = copy.reserve;
  document.getElementById("lock-risk").textContent = copy.risk;
}
lock.addEventListener("input", paintLock);
paintLock();

document.getElementById("prev").addEventListener("click", () => go(index - 1));
document.getElementById("next").addEventListener("click", () => go(index + 1));
document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => go(Number(button.dataset.go)));
});

const menu = document.getElementById("menu");
const openMenuButton = document.getElementById("open-menu");
function closeMenu() {
  menu.hidden = true;
  openMenuButton.setAttribute("aria-expanded", "false");
}
function openMenu() {
  menu.hidden = false;
  openMenuButton.setAttribute("aria-expanded", "true");
}
openMenuButton.addEventListener("click", openMenu);
document.getElementById("close-menu").addEventListener("click", closeMenu);
menu.addEventListener("click", (event) => {
  if (event.target === menu) closeMenu();
});

document.addEventListener("keydown", (event) => {
  const typing = event.target.closest("input, textarea, select");
  if (event.key === "Escape") closeMenu();
  if (typing) return;
  if (["ArrowRight", "ArrowDown", "PageDown"].includes(event.key)) {
    event.preventDefault();
    go(index + 1);
  } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
    event.preventDefault();
    go(index - 1);
  } else if (event.key === "Home") go(0);
  else if (event.key === "End") go(slides.length - 1);
});

let pointer = null;
viewport.addEventListener("pointerdown", (event) => {
  if (event.target.closest("input, textarea, button, a, .thread")) return;
  pointer = { x: event.clientX, y: event.clientY };
});
viewport.addEventListener("pointerup", (event) => {
  if (!pointer) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.2) go(index + (dx < 0 ? 1 : -1));
  pointer = null;
});

let wheelLock = false;
viewport.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaX) < 28 || Math.abs(event.deltaX) < Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    go(index + (event.deltaX > 0 ? 1 : -1));
    setTimeout(() => {
      wheelLock = false;
    }, 650);
  },
  { passive: false }
);

const startParam = new URLSearchParams(location.search).get("slide") || location.hash.replace("#", "");
const start = Math.max(0, Math.min(slides.length - 1, (parseInt(startParam, 10) || 1) - 1));
track.style.transition = "none";
go(start);
requestAnimationFrame(() => {
  track.style.transition = "";
});

const indexDocs = buildIndex(CORPUS);
const thread = document.getElementById("thread");
const form = document.getElementById("ask");
const questionBox = document.getElementById("q");
const mode = document.getElementById("mode");
const keyBox = document.getElementById("keybox");
const keyInput = document.getElementById("key");
let backend = null;
let turns = [];

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function paragraph(text) {
  return `<p>${escapeHtml(text).replace(/\[(.+?)\]/g, "<cite>[$1]</cite>")}</p>`;
}

function renderEmpty() {
  thread.replaceChildren();
  const note = document.createElement("p");
  note.className = "empty";
  note.textContent = `${CORPUS.length} passages are loaded. Ask something a media buyer would ask.`;
  thread.append(note);
}

function addBubble(kind, html) {
  if (thread.querySelector(".empty")) thread.replaceChildren();
  const block = document.createElement("div");
  block.className = `bubble ${kind}`;
  block.innerHTML = html;
  thread.append(block);
  thread.scrollTop = thread.scrollHeight;
  return block;
}

function api(path) {
  const base = String(window.KIDDOM_API || "").replace(/\/$/, "");
  return `${base}${path}`;
}

async function detect() {
  try {
    const response = await fetch(api("/api/health"), { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (data.service === "kiddom-demand") backend = data;
  } catch {
    backend = null;
  }
  if (backend?.openai) {
    keyBox.hidden = true;
    mode.textContent = "OpenAI, grounded in the library";
  } else if (backend) {
    keyBox.hidden = false;
    const saved = localStorage.getItem("kiddom-openai-key") || "";
    if (saved) keyInput.value = saved;
    mode.textContent = saved ? "OpenAI, grounded in the library" : "Library answers, key optional";
  } else {
    keyBox.hidden = true;
    mode.textContent = "Library answers";
  }
}

keyInput?.addEventListener("change", () => {
  const value = keyInput.value.trim();
  if (value) localStorage.setItem("kiddom-openai-key", value);
  else localStorage.removeItem("kiddom-openai-key");
  mode.textContent = value || backend?.openai ? "OpenAI, grounded in the library" : "Library answers, key optional";
});

PROMPTS.forEach((prompt) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = prompt;
  button.addEventListener("click", () => {
    questionBox.value = prompt;
    form.requestSubmit();
  });
  document.getElementById("prompts").append(button);
});

async function askModel(question, hits) {
  const headers = { "Content-Type": "application/json" };
  const stored = (keyInput.value || "").trim();
  if (stored && !window.KIDDOM_API) headers["x-openai-key"] = stored;
  const response = await fetch(api("/api/ask"), {
    method: "POST",
    headers,
    body: JSON.stringify({
      question,
      history: turns.slice(-4),
      passages: hits.map(({ title, source, kind, text }) => ({ title, source, kind, text })),
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The model request failed.");
  return data.answer;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionBox.value.trim();
  if (!question) return;
  const submit = form.querySelector("button");
  submit.disabled = true;
  addBubble("user", `<p class="who">You</p>${paragraph(question)}`);
  questionBox.value = "";
  const prior = turns.filter((turn) => turn.role === "user").slice(-1)[0]?.content || "";
  const hits = search(indexDocs, `${prior} ${question}`.trim(), 6);
  const local = composeExtractive(question, hits);
  let text = local.text;
  let via = "From the library";
  if (backend && (backend.openai || (keyInput.value || "").trim())) {
    try {
      text = await askModel(question, hits);
      via = "OpenAI, from these passages";
    } catch (error) {
      via = "Library fallback";
      text = `${error.message}\n\n${local.text}`;
    }
  }
  turns.push({ role: "user", content: question }, { role: "assistant", content: text });
  const html = [`<p class="who">${escapeHtml(via)}</p>`, ...text.split(/\n\n/).map(paragraph)];
  const bubble = addBubble("assistant", html.join(""));
  if (hits.length) {
    const sources = document.createElement("div");
    sources.className = "sources";
    hits.slice(0, 4).forEach((hit) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = hit.title;
      button.addEventListener("click", () => {
        let note = bubble.querySelector(".passage");
        if (!note) {
          note = document.createElement("p");
          note.className = "passage";
          bubble.append(note);
        }
        note.textContent = `${hit.source}. ${hit.text}`;
      });
      sources.append(button);
    });
    bubble.append(sources);
  }
  submit.disabled = false;
  questionBox.focus();
});

const heroSlot = document.getElementById("brand-hero");
let heroReady = null;

function prepareHero() {
  if (heroReady) return heroReady;
  heroReady = fetch("brand/hero.svg")
    .then((response) => response.text())
    .then((markup) => {
      heroSlot.innerHTML = markup;
      const traces = [...heroSlot.querySelectorAll(".anim-trace")];
      traces.forEach((path, i) => {
        const len = path.getTotalLength();
        path.style.setProperty("--len", `${Math.ceil(len)}px`);
        path.style.setProperty("--d", `${(i * 0.12).toFixed(2)}s`);
        path.style.setProperty("--f", `${(1.2 + i * 0.08).toFixed(2)}s`);
      });
      [...heroSlot.querySelectorAll(".anim-fade:not(.anim-trace)")].forEach((path, i) => {
        path.style.setProperty("--f", `${(1.05 + i * 0.15).toFixed(2)}s`);
      });
    })
    .catch(() => {});
  return heroReady;
}

function playHero() {
  prepareHero().then(() => {
    if (document.body.dataset.theme !== "brand") return;
    heroSlot.classList.remove("is-drawing");
    void heroSlot.offsetWidth;
    heroSlot.classList.add("is-drawing");
  });
}

function applyTheme(theme) {
  const next = theme === "brand" ? "brand" : "dark";
  document.body.dataset.theme = next;
  localStorage.setItem("kiddom-theme", next);
  document.querySelectorAll("[data-theme-set]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.themeSet === next));
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === "brand" ? "#f6f8f8" : "#121614";
  if (next === "brand" && index === 0) playHero();
}

document.querySelectorAll("[data-theme-set]").forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.themeSet));
});

const themeParam = new URLSearchParams(location.search).get("theme");
if (themeParam === "brand" || themeParam === "dark") applyTheme(themeParam);
else if (localStorage.getItem("kiddom-theme") === "brand") applyTheme("brand");

renderEmpty();
detect();
