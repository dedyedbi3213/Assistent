// =====================================================================
// Mijn Assistent — Worker v2
// - De app synct haar instellingen naar KV (/sync)
// - De cron leest die instellingen en stuurt meldingen, ook als de app dicht is
// - Eén bron voor pushes: de cron (de app stuurt niet meer automatisch)
// =====================================================================

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const GEMINI_MODEL = "gemini-3.5-flash-lite";

const SCHEDULE_LESSONS_BY_ISO = {
  "2026-12-15": [
    { title: "Project Interne Logistiek: Excursie", sub: "Peter van Schie • Extern", start: "08:30", end: "12:00" },
  ],
  "2026-12-16": [
    { title: "Interne logistiek en Kwaliteitsbeheer: HC", sub: "Marinus van Haaften", start: "10:00", end: "11:30" },
    { title: "Project Interne Logistiek: WC", sub: "Peter van Schie", start: "12:00", end: "13:00" },
    { title: "Interne logistiek en Kwaliteitsbeheer: WC", sub: "Peter van Schie", start: "13:00", end: "14:30" },
  ],
  "2026-12-18": [
    { title: "Nederlands extra lessen", sub: "Extra lesblok", start: "08:30", end: "10:00" },
    { title: "Toetsinzage Marketing", sub: "Inzage", start: "10:00", end: "11:00" },
    { title: "Engels 1: WC", sub: "Werkcollege", start: "11:00", end: "12:30" },
    { title: "Bodem, water en bemesting: Practicum", sub: "Practicum", start: "13:00", end: "14:30" },
    { title: "Bodem, water en bemesting: HC", sub: "Hoorcollege", start: "15:00", end: "16:30" },
  ],
  "2027-01-05": [
    { title: "TP individuele gesprekken", sub: "Begeleiding", start: "12:00", end: "13:00" },
    { title: "Bodem, water en bemesting: HC", sub: "Hoorcollege", start: "14:00", end: "15:30" },
    { title: "Interne logistiek en Kwaliteitsbeheer: HC", sub: "Hoorcollege", start: "15:30", end: "17:00" },
    { title: "TP individuele gesprekken", sub: "Begeleiding", start: "17:00", end: "18:00" },
  ],
  "2027-01-06": [
    { title: "Bodem, water en bemesting: HC", sub: "Hoorcollege", start: "09:30", end: "11:00" },
    { title: "Interne logistiek en Kwaliteitsbeheer: WC", sub: "Werkcollege", start: "11:00", end: "12:30" },
    { title: "Project Interne Logistiek: WC", sub: "Werkcollege", start: "13:00", end: "14:00" },
  ],
  "2027-01-07": [
    { title: "TP individuele gesprekken", sub: "Begeleiding", start: "11:00", end: "13:00" },
    { title: "Bodem, water en bemesting: Practicum", sub: "Practicum", start: "13:30", end: "15:00" },
    { title: "Engels 1: WC", sub: "Werkcollege", start: "15:30", end: "17:30" },
  ],
  "2027-01-11": [
    { title: "Toets: Interne logistiek & Kwaliteitsbeheer", sub: "Schriftelijke toets", start: "12:00", end: "14:00" },
  ],
  "2027-01-14": [
    { title: "Engels 1: Hogeschooltaaltoets (BYOD)", sub: "Toets op eigen laptop", start: "12:00", end: "14:00" },
  ],
  "2027-01-15": [
    { title: "Toets: Bodem, water en bemesting (BYOD)", sub: "Toets • 100 punten", start: "12:00", end: "14:00" },
  ],
  "2027-01-18": [
    { title: "Engels 1: Presentaties / Gesprekken", sub: "Mondeling", start: "13:00", end: "16:30" },
  ],
  "2027-01-19": [
    { title: "Engels 1: Presentaties / Gesprekken", sub: "Mondeling", start: "09:00", end: "12:30" },
    { title: "Project Teelt: Introductie", sub: "Nieuw project", start: "13:00", end: "14:30" },
    { title: "Bodem, water en bemesting: Practicum Inhaal", sub: "Inhaalmoment", start: "14:30", end: "15:30" },
  ],
  "2027-01-20": [
    { title: "Project Interne Logistiek: Presentaties", sub: "Eindpresentatie", start: "10:00", end: "13:30" },
    { title: "Symposium trends & Innoveren", sub: "Symposium", start: "14:00", end: "17:00" },
  ],
  "2027-01-22": [
    { title: "Engels 1: Presentaties / Gesprekken", sub: "Sessie 1", start: "08:30", end: "11:00" },
    { title: "Engels 1: Presentaties / Gesprekken", sub: "Sessie 2", start: "11:30", end: "14:00" },
    { title: "Engels 1: Presentaties / Gesprekken", sub: "Sessie 3", start: "15:00", end: "17:30" },
  ],
};

// ---------- helpers ----------
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

// Optioneel: zet een secret APP_SECRET; dan moet elke aanroep "Authorization: Bearer <secret>" meesturen.
function isAuthorized(request, env) {
  if (!env.APP_SECRET) return true;
  const header = request.headers.get("Authorization") || "";
  return header === `Bearer ${env.APP_SECRET}`;
}

function parseJsonLoose(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const s = cleaned.indexOf("{");
    const e = cleaned.lastIndexOf("}");
    if (s !== -1 && e > s) return JSON.parse(cleaned.slice(s, e + 1));
    throw new Error("Kon geen geldige JSON uit het Gemini-antwoord halen.");
  }
}

async function callGeminiJson(apiKey, prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.65, maxOutputTokens: 1024, responseMimeType: "application/json" },
    }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload?.error?.message || `Gemini HTTP ${res.status}`);
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return parseJsonLoose(text);
}

async function sendNtfy(topic, title, message, extraHeaders = {}) {
  const cleanTopic = String(topic || "").trim();
  if (!cleanTopic) throw new Error("Geen ntfy-topic opgegeven.");
  const res = await fetch(`https://ntfy.sh/${encodeURIComponent(cleanTopic)}`, {
    method: "POST",
    headers: {
      Title: String(title || "Mijn Assistent").replace(/[^\x20-\x7E]/g, "-").slice(0, 120),
      Priority: "default",
      ...extraHeaders,
    },
    body: String(message || "").slice(0, 1500),
  });
  if (!res.ok) throw new Error(`ntfy HTTP ${res.status}`);
}

function toMins(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return h * 60 + m;
}
function toHHMM(mins) {
  return `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

function getAmsterdamNowParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(date).filter((x) => x.type !== "literal").map((x) => [x.type, x.value]));
  const hour = Number(p.hour) % 24; // sommige runtimes geven "24" om middernacht
  const currentMins = hour * 60 + Number(p.minute);
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { iso: `${p.year}-${p.month}-${p.day}`, currentMins, hhmm: toHHMM(currentMins), weekday: weekdayMap[p.weekday] ?? 0 };
}

// ---------- dagblokken: spiegel van buildDayBlocks() in de app ----------
const DEFAULT_CFG = {
  breakMins: 45,
  leadMins: 10,
  ntfyTopic: "",
  goals: [
    { title: "Klantorder-ontkoppelpunt (KOOP) & Push vs. Pull", subject: "Agrologistiek", trigger: "Begin met mindmap van de keten voor en na het KOOP" },
    { title: "Basisbegrippen: pH, EC, CEC en Veldcapaciteit (pF-curve)", subject: "Bodem, water & bemesting", trigger: "Begin met samenvatting van de getallen en pF-waarden" },
  ],
  storyTitle: "De Tulp",
  sectorTitle: "AI & Datacenter Infrastructuur",
  dayPlans: {},
};

function buildBlocksForDate(iso, weekday, cfg) {
  if (weekday === 0 || weekday === 6) return [];

  const lessons = SCHEDULE_LESSONS_BY_ISO[iso] || [];
  const isFootballDay = weekday === 2 || weekday === 4;
  const blocks = [];
  let lastEnd = 12 * 60;

  if (lessons.length > 0) {
    for (const l of lessons) {
      lastEnd = Math.max(lastEnd, toMins(l.end));
      blocks.push({ title: l.title, sub: l.sub, startMins: toMins(l.start), endMins: toMins(l.end), start: l.start, end: l.end });
    }
  } else {
    lastEnd = 17 * 60;
    blocks.push({ title: "Werk", sub: "Vaste werkdag", startMins: 360, endMins: 1020, start: "06:00", end: "17:00" });
  }

  const [g1, g2] = cfg.goals;
  let tasks = [
    { title: `Leerdoel 1 — ${g1.title}`, sub: `${g1.subject} • ${g1.trigger}` },
    { title: `Leerdoel 2 — ${g2.title}`, sub: `${g2.subject} • ${g2.trigger}` },
    { title: `Keten leren — ${cfg.storyTitle}`, sub: "Lees + beantwoord de terugkoppelvragen (25 min)" },
    { title: `Sector leren — ${cfg.sectorTitle}`, sub: "Analyseer + schrijf kort verslag (25 min)" },
  ];

  let actualBreak = cfg.breakMins;
  const micro = 8;
  if (isFootballDay) {
    const available = 19 * 60 - lastEnd;
    const perTask = 25 + micro;
    if (available < actualBreak + tasks.length * perTask) {
      actualBreak = Math.min(actualBreak, 25);
      const maxTasks = Math.max(1, Math.floor((available - actualBreak) / perTask));
      tasks = tasks.slice(0, maxTasks);
    }
  } else if (tasks.length > 3) {
    tasks = tasks.slice(0, 3);
  }

  let cursor = lastEnd;
  blocks.push({
    title: `Rust & opladen (${actualBreak} min)`,
    sub: "Eten, lopen, even niks — dit is verplicht herstel",
    startMins: cursor, endMins: cursor + actualBreak, start: toHHMM(cursor), end: toHHMM(cursor + actualBreak),
  });
  cursor += actualBreak;

  tasks.forEach((t, idx) => {
    blocks.push({ title: t.title, sub: t.sub, startMins: cursor, endMins: cursor + 25, start: toHHMM(cursor), end: toHHMM(cursor + 25) });
    cursor += 25;
    if (idx < tasks.length - 1) {
      blocks.push({
        title: `Micro-pauze (${micro} min)`,
        sub: "Even strekken, water, scherm weg — voorkomt vermoeidheid",
        startMins: cursor, endMins: cursor + micro, start: toHHMM(cursor), end: toHHMM(cursor + micro),
      });
      cursor += micro;
    }
  });

  if (isFootballDay) {
    blocks.push({ title: "Voetbal", sub: "Vaste trainings- / wedstrijdavond", startMins: 1140, endMins: 1380, start: "19:00", end: "23:00" });
  }
  return blocks;
}

function summarizeDay(blocks) {
  const main = blocks.filter((b) => !b.title.startsWith("Micro-pauze"));
  return main.map((b) => `${b.start} ${b.title}`).join(" | ");
}

async function loadConfig(env) {
  if (!env.STATE) return { ...DEFAULT_CFG, ntfyTopic: String(env.NTFY_TOPIC || "") };
  const stored = await env.STATE.get("config", "json");
  const cfg = { ...DEFAULT_CFG, ...(stored || {}) };
  if (!Array.isArray(cfg.goals) || cfg.goals.length < 2) cfg.goals = DEFAULT_CFG.goals;
  cfg.breakMins = Number(cfg.breakMins) || 45;
  cfg.leadMins = Number(cfg.leadMins) || 10;
  cfg.ntfyTopic = String(cfg.ntfyTopic || env.NTFY_TOPIC || "").trim();
  return cfg;
}

// ---------- endpoints ----------
async function handleSync(request, env) {
  if (!env.STATE) return jsonResponse({ error: "KV-binding STATE ontbreekt." }, 500);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonResponse({ error: "Ongeldige JSON." }, 400);

  const goals = Array.isArray(body.goals) ? body.goals.slice(0, 2).map((g) => ({
    title: String(g?.title || "").slice(0, 160),
    subject: String(g?.subject || "").slice(0, 80),
    trigger: String(g?.trigger || "").slice(0, 200),
  })) : DEFAULT_CFG.goals;

  const dayPlans = {};
  if (body.dayPlans && typeof body.dayPlans === "object") {
    for (const [iso, txt] of Object.entries(body.dayPlans).slice(-14)) {
      dayPlans[String(iso).slice(0, 10)] = String(txt || "").slice(0, 600);
    }
  }

  const cfg = {
    breakMins: [30, 45, 60].includes(Number(body.breakMins)) ? Number(body.breakMins) : 45,
    leadMins: [5, 10, 15].includes(Number(body.leadMins)) ? Number(body.leadMins) : 10,
    ntfyTopic: String(body.ntfyTopic || "").trim().slice(0, 100),
    goals: goals.length === 2 ? goals : DEFAULT_CFG.goals,
    storyTitle: String(body.storyTitle || DEFAULT_CFG.storyTitle).slice(0, 120),
    sectorTitle: String(body.sectorTitle || DEFAULT_CFG.sectorTitle).slice(0, 120),
    dayPlans,
    updatedAt: new Date().toISOString(),
  };
  await env.STATE.put("config", JSON.stringify(cfg));
  return jsonResponse({ ok: true, updatedAt: cfg.updatedAt });
}

async function handleGenerate(request, env) {
  if (!env.GEMINI_API_KEY) return jsonResponse({ error: "GEMINI_API_KEY ontbreekt in Runtime variables and secrets." }, 500);
  const body = await request.json().catch(() => null);
  if (!body) return jsonResponse({ error: "Ongeldige JSON in verzoek." }, 400);

  const type = body.type || "school";
  const context = String(body.context || "").trim();
  let prompt;

  if (type === "dayplan") {
    prompt = context || "Maak een kort dagplan in het Nederlands.";
  } else if (type === "check") {
    const topic = String(body.topic || "Onderwerp");
    const answer = String(body.answer || "");
    const refPoints = Array.isArray(body.referencePoints) ? body.referencePoints.join(" | ") : "";
    prompt = [
      "Je bent een scherpe, behulpzame studiecoach in het Nederlands.",
      `Onderwerp: ${topic}`,
      refPoints ? `Kernpunten: ${refPoints}` : "",
      `Antwoord van de student: ${answer}`,
      "Geef uitsluitend geldige JSON terug:",
      '{"feedback":"Korte, eerlijke terugkoppeling (2-4 zinnen) wat goed is en wat scherper kan.","followUp":"Eén gerichte vervolgvraag om verder te verdiepen."}',
    ].filter(Boolean).join("\n");
  } else if (type === "sector") {
    prompt = [
      "Schrijf in het Nederlands een beknopte, scherpe sectoranalyse voor een student met interesse in investment banking.",
      context ? `Focus: ${context}` : "",
      "Geef uitsluitend geldige JSON terug:",
      '{"headline":"Kijk eens naar <Sectornaam>","intro":"2-3 zinnen over hoe de sector en waardeketen werken.","why":"2-3 zinnen waarom dit interessant is voor analyse (moats, marges, risico\'s).","questions":["Vraag 1","Vraag 2","Vraag 3"]}',
    ].filter(Boolean).join("\n");
  } else {
    prompt = [
      "Schrijf in het Nederlands een boeiend, beknopt hoofdstuk (3 alinea's) voor een hbo-student.",
      context ? `Focus: ${context}` : "Focus: tuinbouw, agribusiness, logistiek of plant/bodem.",
      "Geef uitsluitend geldige JSON terug:",
      '{"title":"Titel van het hoofdstuk","readTime":"Leestijd: circa 3 min","paragraphs":["Alinea 1...","Alinea 2...","Alinea 3..."],"takeaways":["Kernpunt 1","Kernpunt 2","Kernpunt 3"],"questions":["Terugkoppelvraag 1","Terugkoppelvraag 2","Terugkoppelvraag 3"]}',
    ].filter(Boolean).join("\n");
  }

  return jsonResponse(await callGeminiJson(env.GEMINI_API_KEY, prompt));
}

async function handleNotify(request, env) {
  const body = await request.json().catch(() => null);
  if (!body) return jsonResponse({ error: "Ongeldige JSON in verzoek." }, 400);
  const cfg = await loadConfig(env);
  const topic = String(body.topic || cfg.ntfyTopic || "").trim();
  const title = String(body.title || "Mijn Assistent").trim();
  const message = String(body.message || "").trim();
  if (!topic) return jsonResponse({ error: "Geen ntfy-topic opgegeven." }, 400);
  if (!message) return jsonResponse({ error: "Geen berichttekst opgegeven." }, 400);
  await sendNtfy(topic, title, message);
  return jsonResponse({ ok: true });
}

// ---------- cron ----------
async function runCron(event, env) {
  const cfg = await loadConfig(env);
  if (!cfg.ntfyTopic) return;

  const now = getAmsterdamNowParts(new Date(event.scheduledTime || Date.now()));
  const blocks = buildBlocksForDate(now.iso, now.weekday, cfg);
  if (!blocks.length) return;

  const once = async (key, ttlSec) => {
    if (!env.STATE) return true; // zonder KV: geen dedupe mogelijk
    if (await env.STATE.get(key)) return false;
    await env.STATE.put(key, "1", { expirationTtl: ttlSec });
    return true;
  };

  // 1) Ochtendplan: eerste tick na 07:00 (lokaal), één keer per dag
  if (now.currentMins >= 7 * 60 && now.currentMins < 10 * 60) {
    if (await once(`morning:${now.iso}`, 86400)) {
      const plan = cfg.dayPlans?.[now.iso] || summarizeDay(blocks);
      await sendNtfy(cfg.ntfyTopic, `Vandaag (${now.iso})`, plan, { Tags: "sunrise" });
    }
  }

  // 2) Vooraankondiging: blok start over (leadMins-5, leadMins] minuten → precies één tick per blok
  const tick = 5;
  const upcoming = blocks.find((b) => {
    const diff = b.startMins - now.currentMins;
    return diff <= cfg.leadMins && diff > cfg.leadMins - tick && diff > 0;
  });
  if (upcoming && (await once(`lead:${now.iso}:${upcoming.start}:${upcoming.title}`, 7200))) {
    const minsUntil = upcoming.startMins - now.currentMins;
    await sendNtfy(
      cfg.ntfyTopic,
      `Over ${minsUntil} min: ${upcoming.title}`,
      `${upcoming.start}-${upcoming.end} - ${upcoming.sub}`
    );
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const routes = { "/generate": handleGenerate, "/notify": handleNotify, "/sync": handleSync };

    if (routes[path]) {
      if (request.method !== "POST") {
        return jsonResponse({ error: `Methode ${request.method} is niet toegestaan op ${path}.` }, 405);
      }
      if (!isAuthorized(request, env)) return jsonResponse({ error: "Niet geautoriseerd." }, 401);
      try {
        return await routes[path](request, env);
      } catch (err) {
        return jsonResponse({ error: err?.message || "Onbekende fout." }, 500);
      }
    }

    return jsonResponse({ ok: true, service: "assistant-worker", endpoints: Object.keys(routes) });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCron(event, env).catch((e) => console.error("cron fout:", e?.message || e)));
  },
};
