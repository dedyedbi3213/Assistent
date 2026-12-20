const GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_RSS_URL =
  "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664";

const STUDY_GOALS_BANK = [
  {
    id: "log-1",
    subject: "Agrologistiek",
    title: "Klantorder-ontkoppelpunt (KOOP) & Push vs. Pull",
    trigger: "Begin met mindmap van de keten voor en na het KOOP",
    summary:
      "Het KOOP (hoofdvoorraadpunt) geeft aan hoe ver een klantorder stroomopwaarts doordringt in de keten. Vóór het KOOP stuur je op verwachting (forecast, push) met focus op efficiëntie; ná het KOOP stuurt de klantorder het proces (pull) met focus op snelheid en flexibiliteit.",
    question:
      "Wat is het verschil in aansturing vóór en ná het KOOP, en waarom kan het KOOP bij verse groenten niet helemaal vooraan bij het zaaien liggen?",
    answer:
      "Vóór het KOOP werk je op forecast (efficiëntie); ná het KOOP op klantorder (responsiviteit). Bij verse groenten is de teelttijd langer dan de gewenste levertijd.",
  },
  {
    id: "bwb-1",
    subject: "Bodem, water & bemesting",
    title: "Basisbegrippen: pH, EC, CEC en Veldcapaciteit (pF-curve)",
    trigger: "Begin met samenvatting van de getallen en pF-waarden",
    summary:
      "pH bepaalt de opneembaarheid van nutriënten en het bodemleven. EC (mS/cm) meet de totale concentratie opgeloste zouten. CEC (meq/100g) is het vermogen van negatief geladen klei- en humusdeeltjes om kationen te binden. Veldcapaciteit ligt rond pF ≈ 2,0.",
    question:
      "Wat gebeurt er met de wateropname door de plant als de EC in het substraat te hoog oploopt?",
    answer:
      "Een hoge EC verlaagt de waterpotentiaal van het substraat, waardoor osmose de wateropname tegenwerkt.",
  },
  {
    id: "plt-1",
    subject: "Plant",
    title: "Plantencel, Organellen & Eiwitsynthese (Transcriptie/Translatie)",
    trigger: "Begin met mindmap van de cel en DNA-aflezing",
    summary:
      "Een plantencel heeft een cellulose celwand, chloroplasten en een vacuole. Transcriptie (DNA naar m-RNA) vindt plaats in de celkern; translatie (m-RNA naar eiwit via t-RNA) bij de ribosomen.",
    question: "Waar vinden transcriptie en translatie plaats?",
    answer: "Transcriptie in de celkern, translatie bij de ribosomen.",
  },
];

const DEFAULT_SCHOOL_STORY = {
  shortName: "De Tulp",
  title: "De Tulp — Van bol in de kou tot veilingklok",
  readTime: "Leestijd: 4 min",
  takeaways: [
    "Zand / lichte zavel (pH 6,5–7,2): voorkomt Fusarium-rot en houdt calcium/fosfaat opneembaar.",
    "Winterkou (vernalisatie): zet zetmeel in de bol om in suikers voor steelstrekking.",
    "Broeierij op water: hoge RV remt verdamping en Ca-transport, wat 'kiepers' veroorzaakt.",
  ],
  questions: [
    "Wat heb je gelezen over bodem, pH, vernalisatie en het broeiproces?",
    "Waar is dit goed voor (en waar niet) in de praktijk?",
    "Wat kun jij hieruit toepassen in teeltsturing of ketenlogistiek?",
  ],
  paragraphs: [
    "Het verhaal van een snijtulp begint al lang voordat er in de kas ook maar één groen puntje boven het water uitsteekt. In oktober en november, wanneer de Nederlandse akkers afkoelen, worden de tulpenbollen geplant. Telers kiezen hierbij bewust voor goed doorlatende zand- of lichte zavelgrond met een zuurgraad (pH) tussen 6,5 en 7,2.",
    "Bij deze zuurgraad zijn voedingsstoffen zoals calcium en fosfaat goed opneembaar en blijft het risico op bodemschimmels zoals Fusarium beheersbaar. Terwijl de bol rust, zorgt de koudeperiode (vernalisatie) ervoor dat zetmeel wordt omgezet in suikers voor de latere strekking.",
    "In de broeierij op water of substraat stuur je met EC en klimaat op een stevige steel. Te weinig verdamping bij hoge luchtvochtigheid vertraagt het calciumtransport naar de kop, wat tot zwakkere stelen ('kiepers') kan leiden. Na de oogst houdt koeling (2–5 °C) de ademhaling laag tot de veiling en de klant.",
  ],
};

const DEFAULT_SECTOR = {
  headline: "Kijk eens naar AI & Datacenter Infrastructuur",
  intro:
    "Artificial Intelligence draait achter de schermen op enorme datacenters, gespecialiseerde AI-chips, vloeistofkoeling en hoogspanningsnetwerken.",
  why:
    "Hier vloeit veel institutioneel kapitaal naartoe. Als toekomstig investment banker zie je hier het verschil tussen echte schaarste/moats en tijdelijke hype.",
  questions: [
    "Wat is hier de sterkste moat of het grootste risico in de waardeketen?",
    "Welk type bedrijf of schakel zou jij als eerste onderzoeken (en waarom)?",
    "Wat neem jij hieruit mee in je investment-analyse?",
  ],
};

function getCorsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function jsonResponse(env, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...getCorsHeaders(env),
    },
  });
}

function checkAuth(request, env) {
  const expected = String(env.APP_AUTH_TOKEN || "").trim();
  if (!expected) {
    return jsonResponse(
      env,
      { error: "APP_AUTH_TOKEN ontbreekt in Worker secrets." },
      500
    );
  }
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (token !== expected) {
    return jsonResponse(env, { error: "Niet geautoriseerd." }, 401);
  }
  return null;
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
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Kon geen geldige JSON uit het Gemini-antwoord halen.");
  }
}

async function callGeminiJson(apiKey, prompt) {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY ontbreekt in Worker secrets.");
  }
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error?.message |

| `Gemini HTTP ${res.status}`);
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text |

| "";
  return parseJsonLoose(text);
}

async function sendNtfyJson(
  env,
  { title, message, priority = 3, tags = [], click, actions = [] }
) {
  const topic = String(env.NTFY_TOPIC |

| "").trim();
  if (!topic) {
    throw new Error("NTFY_TOPIC ontbreekt in Worker secrets.");
  }

  const body = {
    topic,
    title: String(title |

| "Mijn Assistent").slice(0, 120),
    message: String(message |

| "").slice(0, 1500),
    priority,
  };
  if (Array.isArray(tags) && tags.length > 0) body.tags = tags;
  if (click) body.click = click;
  if (Array.isArray(actions) && actions.length > 0) {
    body.actions = actions.slice(0, 3);
  }

  const res = await fetch("https://ntfy.sh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ntfy HTTP ${res.status}: ${errText}`);
  }
}

function toMins(hhmm) {
  const [h, m] = String(hhmm |

| "00:00").split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function addDaysIso(iso, deltaDays) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getAmsterdamNowParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt
      .formatToParts(date)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value])
  );
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const iso = `${parts.year}-${parts.month}-${parts.day}`;
  const currentMins = hour * 60 + minute;
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = weekdayMap[parts.weekday] ?? date.getUTCDay();
  return { iso, currentMins, hhmm: toHHMM(currentMins), weekday };
}

function getGoalById(id) {
  return STUDY_GOALS_BANK.find((g) => g.id === id) |

| STUDY_GOALS_BANK[0];
}

function buildScheduledBlocks({
  day,
  lessons,
  settings,
  goalIds,
  schoolStory,
  sector,
}) {
  if (!day) return [];
  const isWeekend = day.weekday === 0 |

| day.weekday === 6;
  const isHoliday = Boolean(day.holiday);
  if (isWeekend |

| isHoliday) return [];

  const hasLessons = Array.isArray(lessons) && lessons.length > 0;
  const isWorkDay = !hasLessons;
  const isFootballDay = day.weekday === 2 |

| day.weekday === 4;
  const breakMins = Number(settings?.break_mins) |

| 45;
  const blocks = [];
  let lastEnd = 12 * 60;

  if (hasLessons) {
    for (const l of lessons) {
      const start = l.start_hhmm |

| l.start;
      const end = l.end_hhmm |

| l.end;
      lastEnd = Math.max(lastEnd, toMins(end));
      blocks.push({
        kind: "lesson",
        title: l.title,
        sub: l.sub |

| "",
        startMins: toMins(start),
        endMins: toMins(end),
        start,
        end,
      });
    }
  } else if (isWorkDay) {
    lastEnd = 17 * 60;
    blocks.push({
      kind: "work",
      title: "Werk",
      sub: "Vrije schooldag • Vaste werkdag",
      startMins: 360,
      endMins: 1020,
      start: "06:00",
      end: "17:00",
    });
  }

  const g1 = getGoalById(goalIds?.[0]);
  const g2 = getGoalById(goalIds?.[1]);
  const storyTitle = (schoolStory?.title |

| DEFAULT_SCHOOL_STORY.title)
    .split("—")[0]
    .trim();
  const sectorTitle = (sector?.headline |

| DEFAULT_SECTOR.headline).replace(
    "Kijk eens naar ",
    ""
  );

  let studyTasks = [
    {
      key: "goal-0",
      title: `Leerdoel 1 — ${g1.title}`,
      sub: `${g1.subject} • ${g1.trigger}`,
      actionType: "goal",
      goalId: g1.id,
      duration: 25,
    },
    {
      key: "goal-1",
      title: `Leerdoel 2 — ${g2.title}`,
      sub: `${g2.subject} • ${g2.trigger}`,
      actionType: "goal",
      goalId: g2.id,
      duration: 25,
    },
    {
      key: "keten",
      title: `Keten leren — ${storyTitle}`,
      sub: "Lees + beantwoord de terugkoppelvragen (25 min)",
      actionType: "tab",
      targetTab: "school",
      duration: 25,
    },
    {
      key: "sector",
      title: `Sector leren — ${sectorTitle}`,
      sub: "Analyseer + schrijf kort verslag (25 min)",
      actionType: "tab",
      targetTab: "sector",
      duration: 25,
    },
  ];

  let actualBreak = breakMins;
  let cursor = lastEnd;
  const microBreak = 8;

  if (isFootballDay) {
    const footballStart = 19 * 60;
    const availableMins = footballStart - lastEnd;
    const neededPerTask = 25 + microBreak;
    if (availableMins < actualBreak + studyTasks.length * neededPerTask) {
      actualBreak = Math.min(actualBreak, 25);
      const maxTasks = Math.max(
        1,
        Math.floor((availableMins - actualBreak) / neededPerTask)
      );
      studyTasks = studyTasks.slice(0, maxTasks);
    }
  } else {
    studyTasks = studyTasks.slice(0, 3);
  }

  blocks.push({
    kind: "break",
    title: `Rust & opladen (${actualBreak} min)`,
    sub: "Eten, lopen, even niks — verplicht herstel",
    startMins: cursor,
    endMins: cursor + actualBreak,
    start: toHHMM(cursor),
    end: toHHMM(cursor + actualBreak),
  });
  cursor += actualBreak;

  studyTasks.forEach((task, idx) => {
    const dur = task.duration |

| 25;
    blocks.push({
      kind: "study",
      key: task.key,
      title: task.title,
      sub: task.sub,
      startMins: cursor,
      endMins: cursor + dur,
      start: toHHMM(cursor),
      end: toHHMM(cursor + dur),
      actionType: task.actionType,
      goalId: task.goalId,
      targetTab: task.targetTab,
    });
    cursor += dur;

    if (idx < studyTasks.length - 1) {
      blocks.push({
        kind: "break",
        title: `Micro-pauze (${microBreak} min)`,
        sub: "Even strekken, water, scherm weg",
        startMins: cursor,
        endMins: cursor + microBreak,
        start: toHHMM(cursor),
        end: toHHMM(cursor + microBreak),
      });
      cursor += microBreak;
    }
  });

  if (isFootballDay) {
    blocks.push({
      kind: "football",
      title: "Voetbal",
      sub: "Vaste trainings- / wedstrijdavond",
      startMins: 19 * 60,
      endMins: 23 * 60,
      start: "19:00",
      end: "23:00",
    });
  }

  return blocks;
}

function buildLocalDayPlan(day, blocks) {
  if (!day) return "Geen roosterdag gevonden.";
  if (day.holiday) {
    return "Vandaag is het vakantie — geen vaste lessen of werkblokken. Geniet van je vrije dag of pak optioneel één kort focusblok.";
  }
  if (day.weekday === 0 |

| day.weekday === 6) {
    return "Weekend — geen vaste blokken. Pak zelf 1–2 focus-sprints als je wilt, of laad lekker op.";
  }
  if (!blocks.length) {
    return "Geen vaste blokken gepland vandaag.";
  }
  const lessons = blocks.filter((b) => b.kind === "lesson" |

| b.kind === "work");
  const mainBreak = blocks.find(
    (b) => b.kind === "break" && b.endMins - b.startMins >= 20
  );
  const study = blocks.filter((b) => b.kind === "study");
  const football = blocks.find((b) => b.kind === "football");
  const parts = [];
  if (lessons.length === 1) {
    parts.push(
      `Je hebt ${lessons[0].title.toLowerCase()} van ${lessons[0].start} tot ${lessons[0].end}.`
    );
  } else if (lessons.length > 1) {
    parts.push(
      `Eerst lessen/werk van ${lessons[0].start} tot ${lessons[lessons.length - 1].end} (${lessons.length} blokken).`
    );
  }
  if (mainBreak) {
    parts.push(`Daarna ${mainBreak.start}–${mainBreak.end}: rust, eten en opladen.`);
  }
  if (study.length > 0) {
    parts.push(
      `Focusblokken: ${study
        .map((s) => `${s.start} ${s.title.split("—")[0].trim()}`)
        .join(" → ")}.`
    );
  }
  if (football) {
    parts.push(`Avond: voetbal ${football.start}–${football.end}.`);
  }
  return parts.join(" ");
}

async function getSettings(db) {
  const row = await db
    .prepare("SELECT * FROM settings WHERE id = 1")
    .first();
  return (
    row |

| {
      id: 1,
      break_mins: 45,
      lead_mins: 10,
      subject_filter: "ALL",
      morning_brief_time: "06:30",
      sound_enabled: 1,
      light_mode: 0,
    }
  );
}

async function getLatestContent(db, type) {
  const row = await db
    .prepare(
      "SELECT payload_json, iso_date, created_at FROM content_items WHERE type = ? ORDER BY id DESC LIMIT 1"
    )
    .bind(type)
    .first();
  if (!row) return null;
  try {
    return {
      ...JSON.parse(row.payload_json),
      _isoDate: row.iso_date,
      _createdAt: row.created_at,
    };
  } catch {
    return null;
  }
}

async function getDayContext(db, iso) {
  const day = await db
    .prepare("SELECT * FROM schedule_days WHERE iso_date = ?")
    .bind(iso)
    .first();
  const { results: lessons } = await db
    .prepare(
      "SELECT title, sub, start_hhmm, end_hhmm FROM lessons WHERE iso_date = ? ORDER BY start_hhmm ASC"
    )
    .bind(iso)
    .all();
  const dailyState = await db
    .prepare("SELECT * FROM daily_state WHERE iso_date = ?")
    .bind(iso)
    .first();
  const { results: doneRows } = await db
    .prepare("SELECT task_key FROM task_completions WHERE iso_date = ?")
    .bind(iso)
    .all();
  const doneSet = new Set((doneRows |

| []).map((r) => r.task_key));
  let goalIds = ["log-1", "bwb-1"];
  if (dailyState?.goal_ids_json) {
    try {
      goalIds = JSON.parse(dailyState.goal_ids_json);
    } catch {}
  }
  return {
    day,
    lessons: lessons |

| [],
    dailyState,
    goalIds,
    doneSet,
  };
}

async function hasSentNotification(db, iso, alertKey) {
  const row = await db
    .prepare(
      "SELECT 1 AS ok FROM sent_notifications WHERE iso_date = ? AND alert_key = ?"
    )
    .bind(iso, alertKey)
    .first();
  return Boolean(row);
}

async function markNotificationSent(db, iso, alertKey) {
  await db
    .prepare(
      "INSERT OR IGNORE INTO sent_notifications (iso_date, alert_key) VALUES (?, ?)"
    )
    .bind(iso, alertKey)
    .run();
}

function stripXml(str) {
  return String(str |

| "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchAndSummarizeNews(env, iso) {
  const rssUrl = env.RSS_URL |

| DEFAULT_RSS_URL;
  const rssRes = await fetch(rssUrl, {
    headers: { "User-Agent": "Mozilla/5.0 AssistantWorker/1.0" },
  });
  if (!rssRes.ok) {
    throw new Error(`RSS HTTP ${rssRes.status}`);
  }
  const xml = await rssRes.text();
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < 8) {
    const block = match[1];
    const title = stripXml(
      (block.match(/<title>([\s\S]*?)<\/title>/) |

| [])[1] |
| ""
    );
    const desc = stripXml(
      (block.match(/<description>([\s\S]*?)<\/description>/) |

| [])[1] |
| ""
    );
    const link = stripXml(
      (block.match(/<link>([\s\S]*?)<\/link>/) |

| [])[1] |
| ""
    );
    if (title) items.push({ title, desc: desc.slice(0, 220), link });
  }
  if (!items.length) {
    throw new Error("Geen RSS-items gevonden.");
  }

  const prompt = [
    "Je bent een beknopte beursanalist die in het Nederlands schrijft voor een student met interesse in Nasdaq en AI-aandelen.",
    `Datum: ${iso}.`,
    "Vat onderstaand CNBC-nieuws samen tot een strakke Trade News briefing.",
    "Koppen:",
    items.map((i, idx) => `${idx + 1}. ${i.title} — ${i.desc}`).join("\n"),
    "Geef uitsluitend geldige JSON terug:",
    '{"headline":"Korte hoofdkop","summary":"2-3 zinnen overzicht van de belangrijkste markttoon.","dateLabel":"Vandaag • CNBC RSS","items":[{"tag":"MACRO","title":"Titel 1","body":"Korte uitleg 1"},{"tag":"AI / TECH","title":"Titel 2","body":"Korte uitleg 2"},{"tag":"MARKT","title":"Titel 3","body":"Korte uitleg 3"}]}',
  ].join("\n");

  const newsObj = await callGeminiJson(env.GEMINI_API_KEY, prompt);
  newsObj.source = "CNBC RSS + Gemini";
  newsObj.updatedAt = new Date().toISOString();
  newsObj.links = items.slice(0, 5).map((i) => ({ title: i.title, url: i.link }));

  await env.DB.prepare(
    "INSERT INTO content_items (type, iso_date, payload_json) VALUES ('news', ?, ?)"
  )
    .bind(iso, JSON.stringify(newsObj))
    .run();

  return newsObj;
}

async function generateAndStoreContent(env, type, iso, extraContext = "") {
  if (type === "news") {
    return fetchAndSummarizeNews(env, iso);
  }

  if (type === "sector") {
    const prompt = [
      "Schrijf in het Nederlands een beknopte, scherpe sectoranalyse voor een student met interesse in investment banking.",
      extraContext ? `Focus: ${extraContext}` : "",
      "Geef uitsluitend geldige JSON terug:",
      '{"headline":"Kijk eens naar <Sectornaam>","intro":"2-3 zinnen over hoe de sector en waardeketen werken.","why":"2-3 zinnen waarom dit interessant is voor analyse (moats, marges, risico\'s).","questions":["Vraag 1","Vraag 2","Vraag 3"]}',
    ]
      .filter(Boolean)
      .join("\n");
    const parsed = await callGeminiJson(env.GEMINI_API_KEY, prompt);
    await env.DB.prepare(
      "INSERT INTO content_items (type, iso_date, payload_json) VALUES ('sector', ?, ?)"
    )
      .bind(iso, JSON.stringify(parsed))
      .run();
    return parsed;
  }

  // school
  const prompt = [
    "Schrijf in het Nederlands een boeiend, beknopt hoofdstuk (3 alinea's) voor een hbo-student.",
    extraContext
      ? `Focus: ${extraContext}`
      : "Focus: tuinbouw, agribusiness, agrologistiek, bodem, water, bemesting of plant.",
    "Geef uitsluitend geldige JSON terug:",
    '{"title":"Titel van het hoofdstuk","readTime":"Leestijd: circa 3 min","paragraphs":["Alinea 1...","Alinea 2...","Alinea 3..."],"takeaways":["Kernpunt 1","Kernpunt 2","Kernpunt 3"],"questions":["Terugkoppelvraag 1","Terugkoppelvraag 2","Terugkoppelvraag 3"]}',
  ].join("\n");
  const parsed = await callGeminiJson(env.GEMINI_API_KEY, prompt);
  await env.DB.prepare(
    "INSERT INTO content_items (type, iso_date, payload_json) VALUES ('school', ?, ?)"
  )
    .bind(iso, JSON.stringify(parsed))
    .run();
  return parsed;
}

async function generateAndStoreDayPlan(env, iso, blocks, day, nowHHMM) {
  const scheduleLines = (blocks |

| [])
    .map(
      (b) => `- ${b.start}–${b.end} [${b.kind.toUpperCase()}] ${b.title}`
    )
    .join("\n");

  const prompt = [
    "Je bent de persoonlijke dag-coach van een hbo-student (tuinbouw/agribusiness + interesse in investment banking).",
    "Schrijf in het Nederlands een kort, helder dagplan in spreektaal.",
    "Max 4 zinnen, noem concrete tijden en eindig met de eerstvolgende stap.",
    `Datum: ${day?.label |

| iso} (${iso}), huidige tijd: ${nowHHMM}.`,
    day?.holiday ? "Let op: het is vakantie." : "",
    "Agenda-blokken:",
    scheduleLines |

| "- (geen vaste blokken)",
    "Geef uitsluitend geldige JSON terug:",
    '{"plan":"Het dagplan in spreektaal.","nextAction":"Eén zin: wat je als volgende moet doen.","phonePush":"Max 2 korte zinnen voor een telefoonmelding."}',
  ]
    .filter(Boolean)
    .join("\n");

  const parsed = await callGeminiJson(env.GEMINI_API_KEY, prompt);
  await env.DB.prepare(
    `INSERT INTO daily_state (iso_date, dayplan_json, source, updated_at)
     VALUES (?, ?, 'ai', datetime('now'))
     ON CONFLICT(iso_date) DO UPDATE SET
       dayplan_json = excluded.dayplan_json,
       source = 'ai',
       updated_at = datetime('now')`
  )
    .bind(iso, JSON.stringify(parsed))
    .run();
  return parsed;
}

async function handleBootstrap(request, env) {
  const url = new URL(request.url);
  const now = getAmsterdamNowParts();
  const targetIso = url.searchParams.get("date") |

| now.iso;

  const settings = await getSettings(env.DB);
  const { results: scheduleDays } = await env.DB.prepare(
    "SELECT iso_date AS iso, label, weekday, holiday FROM schedule_days ORDER BY iso_date ASC"
  ).all();
  const { results: allLessons } = await env.DB.prepare(
    "SELECT iso_date, title, sub, start_hhmm AS start, end_hhmm AS end FROM lessons ORDER BY iso_date ASC, start_hhmm ASC"
  ).all();

  const lessonsByIso = {};
  for (const l of allLessons |

| []) {
    if (!lessonsByIso[l.iso_date]) lessonsByIso[l.iso_date] = [];
    lessonsByIso[l.iso_date].push({
      title: l.title,
      sub: l.sub,
      start: l.start,
      end: l.end,
    });
  }

  const days = (scheduleDays |

| []).map((d) => ({
    iso: d.iso,
    label: d.label,
    weekday: d.weekday,
    holiday: Boolean(d.holiday),
    lessons: lessonsByIso[d.iso] |

| [],
  }));

  const { results: dailyRows } = await env.DB.prepare(
    "SELECT iso_date, goal_ids_json, dayplan_json, source FROM daily_state"
  ).all();
  const dailyStates = {};
  for (const r of dailyRows |

| []) {
    dailyStates[r.iso_date] = {
      goalIds: JSON.parse(r.goal_ids_json |

| '["log-1","bwb-1"]'),
      dayPlan: r.dayplan_json ? JSON.parse(r.dayplan_json) : null,
      source: r.source,
    };
  }

  const { results: doneRows } = await env.DB.prepare(
    "SELECT iso_date, task_key FROM task_completions"
  ).all();
  const doneTasksByDay = {};
  for (const r of doneRows |

| []) {
    if (!doneTasksByDay[r.iso_date]) doneTasksByDay[r.iso_date] = {};
    doneTasksByDay[r.iso_date][r.task_key] = true;
  }

  const { results: reflectionRows } = await env.DB.prepare(
    "SELECT id, kind, topic, text, ai_feedback, created_at FROM reflections ORDER BY id DESC LIMIT 40"
  ).all();

  const schoolStory =
    (await getLatestContent(env.DB, "school")) |

| DEFAULT_SCHOOL_STORY;
  const sector = (await getLatestContent(env.DB, "sector")) |

| DEFAULT_SECTOR;
  const tradeNews = await getLatestContent(env.DB, "news");

  return jsonResponse(env, {
    ok: true,
    now,
    targetIso,
    settings: {
      breakMins: settings.break_mins,
      leadMins: settings.lead_mins,
      subjectFilter: settings.subject_filter,
      morningBriefTime: settings.morning_brief_time,
      soundEnabled: Boolean(settings.sound_enabled),
      lightMode: Boolean(settings.light_mode),
    },
    scheduleDays: days,
    dailyStates,
    doneTasksByDay,
    schoolStory,
    sector,
    tradeNews,
    goalsBank: STUDY_GOALS_BANK,
    schoolReflections: (reflectionRows |

| [])
      .filter((r) => r.kind === "school")
      .map((r) => ({ id: r.id, topic: r.topic, text: r.text })),
    watchlist: (reflectionRows |

| [])
      .filter((r) => r.kind === "sector")
      .map((r) => ({ id: r.id, sector: r.topic, note: r.text })),
  });
}

async function handleSaveSettings(request, env) {
  const body = await request.json().catch(() => ({}));
  const current = await getSettings(env.DB);
  const breakMins = Number(body.breakMins ?? current.break_mins) |

| 45;
  const leadMins = Number(body.leadMins ?? current.lead_mins) |

| 10;
  const subjectFilter = String(
    body.subjectFilter ?? current.subject_filter ?? "ALL"
  );
  const morningBriefTime = /^\d{2}:\d{2}$/.test(body.morningBriefTime |

| "")
    ? body.morningBriefTime
    : current.morning_brief_time |

| "06:30";
  const soundEnabled =
    body.soundEnabled !== undefined
      ? body.soundEnabled
        ? 1
        : 0
      : current.sound_enabled;
  const lightMode =
    body.lightMode !== undefined
      ? body.lightMode
        ? 1
        : 0
      : current.light_mode;

  await env.DB.prepare(
    `UPDATE settings
     SET break_mins = ?, lead_mins = ?, subject_filter = ?,
         morning_brief_time = ?, sound_enabled = ?, light_mode = ?,
         updated_at = datetime('now')
     WHERE id = 1`
  )
    .bind(
      breakMins,
      leadMins,
      subjectFilter,
      morningBriefTime,
      soundEnabled,
      lightMode
    )
    .run();

  return jsonResponse(env, {
    ok: true,
    settings: {
      breakMins,
      leadMins,
      subjectFilter,
      morningBriefTime,
      soundEnabled: Boolean(soundEnabled),
      lightMode: Boolean(lightMode),
    },
  });
}

async function handleTaskComplete(request, env, toggle = false) {
  const body = await request.json().catch(() => ({}));
  const now = getAmsterdamNowParts();
  const iso = String(body.iso |

| body.isoDate |
| now.iso);
  const taskKey = String(body.taskKey |

| "").trim();
  if (!taskKey) {
    return jsonResponse(env, { error: "taskKey ontbreekt." }, 400);
  }

  if (toggle) {
    const existing = await env.DB.prepare(
      "SELECT 1 FROM task_completions WHERE iso_date = ? AND task_key = ?"
    )
      .bind(iso, taskKey)
      .first();
    if (existing) {
      await env.DB.prepare(
        "DELETE FROM task_completions WHERE iso_date = ? AND task_key = ?"
      )
        .bind(iso, taskKey)
        .run();
      return jsonResponse(env, { ok: true, iso, taskKey, done: false });
    }
  }

  await env.DB.prepare(
    "INSERT OR IGNORE INTO task_completions (iso_date, task_key) VALUES (?, ?)"
  )
    .bind(iso, taskKey)
    .run();
  return jsonResponse(env, { ok: true, iso, taskKey, done: true });
}

async function handleSetGoals(request, env) {
  const body = await request.json().catch(() => ({}));
  const now = getAmsterdamNowParts();
  const iso = String(body.iso |

| now.iso);
  const goalIds = Array.isArray(body.goalIds) ? body.goalIds.slice(0, 2) : [];
  if (!goalIds.length) {
    return jsonResponse(env, { error: "goalIds ontbreekt." }, 400);
  }
  await env.DB.prepare(
    `INSERT INTO daily_state (iso_date, goal_ids_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(iso_date) DO UPDATE SET
       goal_ids_json = excluded.goal_ids_json,
       updated_at = datetime('now')`
  )
    .bind(iso, JSON.stringify(goalIds))
    .run();
  return jsonResponse(env, { ok: true, iso, goalIds });
}

async function handleSaveReflection(request, env) {
  const body = await request.json().catch(() => ({}));
  const kind = body.kind === "sector" ? "sector" : "school";
  const topic = String(body.topic |

| "").trim();
  const text = String(body.text |

| "").trim();
  if (!topic |

| !text) {
    return jsonResponse(env, { error: "topic en text zijn verplicht." }, 400);
  }
  const result = await env.DB.prepare(
    "INSERT INTO reflections (kind, topic, text) VALUES (?, ?, ?)"
  )
    .bind(kind, topic, text)
    .run();
  return jsonResponse(env, {
    ok: true,
    id: result?.meta?.last_row_id,
    kind,
    topic,
    text,
  });
}

async function handleDeleteReflection(env, id) {
  await env.DB.prepare("DELETE FROM reflections WHERE id = ?").bind(id).run();
  return jsonResponse(env, { ok: true, id });
}

async function handleGenerate(request, env) {
  const body = await request.json().catch(() => ({}));
  const type = body?.type |

| "school";
  const context = String(body?.context |

| "").trim();
  const now = getAmsterdamNowParts();
  const iso = String(body?.dayIso |

| now.iso);

  if (type === "dayplan") {
    const settings = await getSettings(env.DB);
    const { day, lessons, goalIds } = await getDayContext(env.DB, iso);
    const schoolStory =
      (await getLatestContent(env.DB, "school")) |

| DEFAULT_SCHOOL_STORY;
    const sector = (await getLatestContent(env.DB, "sector")) |

| DEFAULT_SECTOR;
    const blocks = buildScheduledBlocks({
      day,
      lessons,
      settings,
      goalIds,
      schoolStory,
      sector,
    });
    const parsed = await generateAndStoreDayPlan(
      env,
      iso,
      blocks,
      day,
      now.hhmm
    );
    return jsonResponse(env, parsed);
  }

  if (type === "check") {
    const topic = String(body?.topic |

| "Onderwerp");
    const answer = String(body?.answer |

| "");
    const refPoints = Array.isArray(body?.referencePoints)
      ? body.referencePoints.join(" | ")
      : "";
    const prompt = [
      "Je bent een scherpe, behulpzame studiecoach in het Nederlands.",
      `Onderwerp: ${topic}`,
      refPoints ? `Kernpunten: ${refPoints}` : "",
      `Antwoord van de student: ${answer}`,
      "Geef uitsluitend geldige JSON terug:",
      '{"feedback":"Korte, eerlijke terugkoppeling (2-4 zinnen) wat goed is en wat scherper kan.","followUp":"Eén gerichte vervolgvraag om verder te verdiepen."}',
    ]
      .filter(Boolean)
      .join("\n");
    const parsed = await callGeminiJson(env.GEMINI_API_KEY, prompt);
    return jsonResponse(env, parsed);
  }

  if (type === "news") {
    const news = await fetchAndSummarizeNews(env, iso);
    return jsonResponse(env, news);
  }

  const parsed = await generateAndStoreContent(env, type, iso, context);
  return jsonResponse(env, parsed);
}

async function handleNotify(request, env) {
  const body = await request.json().catch(() => ({}));
  const title = String(body?.title |

| "Mijn Assistent").trim();
  const message = String(body?.message |

| "").trim();
  if (!message) {
    return jsonResponse(env, { error: "Geen berichttekst opgegeven." }, 400);
  }
  const appUrl = env.APP_URL && !env.APP_URL.includes("VUL_HIER")
    ? env.APP_URL
    : undefined;
  await sendNtfyJson(env, {
    title,
    message,
    priority: 3,
    tags: ["memo"],
    click: appUrl,
  });
  return jsonResponse(env, { ok: true });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: getCorsHeaders(env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") |

| "/";

    if (path === "/" |

| path === "/api/health") {
      return jsonResponse(env, {
        ok: true,
        service: "assistent-worker",
        endpoints: [
          "/api/bootstrap",
          "/api/settings",
          "/api/tasks/complete",
          "/api/tasks/toggle",
          "/api/goals/set",
          "/api/reflections",
          "/api/generate",
          "/api/notify",
        ],
      });
    }

    const authError = checkAuth(request, env);
    if (authError) return authError;

    try {
      if (path === "/api/bootstrap" && request.method === "GET") {
        return await handleBootstrap(request, env);
      }
      if (path === "/api/settings" && request.method === "POST") {
        return await handleSaveSettings(request, env);
      }
      if (path === "/api/tasks/complete" && request.method === "POST") {
        return await handleTaskComplete(request, env, false);
      }
      if (path === "/api/tasks/toggle" && request.method === "POST") {
        return await handleTaskComplete(request, env, true);
      }
      if (path === "/api/goals/set" && request.method === "POST") {
        return await handleSetGoals(request, env);
      }
      if (path === "/api/reflections" && request.method === "POST") {
        return await handleSaveReflection(request, env);
      }
      const delMatch = path.match(/^\/api\/reflections\/(\d+)$/);
      if (delMatch && request.method === "DELETE") {
        return await handleDeleteReflection(env, Number(delMatch[1]));
      }
      if ((path === "/generate" |

| path === "/api/generate") && request.method === "POST") {
        return await handleGenerate(request, env);
      }
      if ((path === "/notify" |

| path === "/api/notify") && request.method === "POST") {
        return await handleNotify(request, env);
      }
      return jsonResponse(env, { error: "Endpoint niet gevonden." }, 404);
    } catch (err) {
      return jsonResponse(
        env,
        { error: err?.message |

| "Onbekende serverfout." },
        500
      );
    }
  },

  async scheduled(event, env, ctx) {
    if (!env.NTFY_TOPIC |

| !env.DB) return;

    const now = getAmsterdamNowParts(new Date(event.scheduledTime |

| Date.now()));
    const settings = await getSettings(env.DB);
    const { day, lessons, goalIds, doneSet } = await getDayContext(
      env.DB,
      now.iso
    );
    const schoolStory =
      (await getLatestContent(env.DB, "school")) |

| DEFAULT_SCHOOL_STORY;
    const sector = (await getLatestContent(env.DB, "sector")) |

| DEFAULT_SECTOR;
    const blocks = buildScheduledBlocks({
      day,
      lessons,
      settings,
      goalIds,
      schoolStory,
      sector,
    });

    const appBase =
      env.APP_URL && !env.APP_URL.includes("VUL_HIER") ? env.APP_URL.replace(/\/$/, "") : "";
    const workerBase = (env.WORKER_URL |

| "").replace(/\/$/, "");
    const leadMins = Number(settings.lead_mins) |

| 10;

    // 1. Ochtendbriefing (rond ingestelde tijd op werk-/schooldag, 09:00 op vrije dag)
    const isFreeDay = !day |

| day.holiday |
| day.weekday === 0 |
| day.weekday === 6;
    const morningTarget = isFreeDay
      ? 9 * 60
      : toMins(settings.morning_brief_time |

| "06:30");

    if (
      now.currentMins >= morningTarget &&
      now.currentMins < morningTarget + 30
    ) {
      const alertKey = `morning-${now.iso}`;
      const alreadySent = await hasSentNotification(env.DB, now.iso, alertKey);
      if (!alreadySent) {
        await markNotificationSent(env.DB, now.iso, alertKey);
        ctx.waitUntil(
          (async () => {
            let pushText = buildLocalDayPlan(day, blocks);
            if (!isFreeDay && env.GEMINI_API_KEY) {
              try {
                const aiPlan = await generateAndStoreDayPlan(
                  env,
                  now.iso,
                  blocks,
                  day,
                  now.hhmm
                );
                if (aiPlan?.phonePush |

| aiPlan?.plan) {
                  pushText = aiPlan.phonePush |

| aiPlan.plan;
                }
              } catch (e) {
                console.warn("AI ochtendplan mislukt:", e.message);
              }
            }
            const actions = appBase
              ? [{ action: "view", label: "Open dagagenda", url: `${appBase}?tab=agenda` }]
              : [];
            await sendNtfyJson(env, {
              title: isFreeDay
                ? `Goedemorgen (${day?.label |

| now.iso})`
                : `Dagplan ${day?.label |

| now.iso}`,
              message: pushText,
              priority: 3,
              tags: ["sunrise"],
              click: appBase ? `${appBase}?tab=agenda` : undefined,
              actions,
            });
          })()
        );
      }
    }

    // 2. Live Trade News ophalen (07:00 en 14:30 CET/CEST)
    const newsSlot =
      now.currentMins >= 7 * 60 && now.currentMins < 7 * 60 + 20
        ? "news-am"
        : now.currentMins >= 14 * 60 + 30 && now.currentMins < 14 * 60 + 50
          ? "news-pm"
          : null;
    if (newsSlot && env.GEMINI_API_KEY) {
      const sent = await hasSentNotification(env.DB, now.iso, newsSlot);
      if (!sent) {
        await markNotificationSent(env.DB, now.iso, newsSlot);
        ctx.waitUntil(
          fetchAndSummarizeNews(env, now.iso).catch((e) =>
            console.warn("RSS nieuws fout:", e.message)
          )
        );
      }
    }

    // 3. Avondvoorbereiding voor morgen (rond 21:00)
    if (
      now.currentMins >= 21 * 60 &&
      now.currentMins < 21 * 60 + 20 &&
      env.GEMINI_API_KEY
    ) {
      const prepKey = `prep-${now.iso}`;
      const sent = await hasSentNotification(env.DB, now.iso, prepKey);
      if (!sent) {
        await markNotificationSent(env.DB, now.iso, prepKey);
        const tomorrowIso = addDaysIso(now.iso, 1);
        ctx.waitUntil(
          (async () => {
            try {
              await generateAndStoreContent(env, "school", tomorrowIso);
              await generateAndStoreContent(env, "sector", tomorrowIso);
            } catch (e) {
              console.warn("Avondvoorbereiding fout:", e.message);
            }
          })()
        );
      }
    }

    // 4. Vooraankondiging voor aankomend blok
    if (blocks.length > 0) {
      const upcoming = blocks.find((b) => {
        if (b.key && doneSet.has(b.key)) return false;
        const diff = b.startMins - now.currentMins;
        return diff >= 1 && diff <= leadMins;
      });

      if (upcoming) {
        const alertKey = `block-${upcoming.start}-${upcoming.key |

| upcoming.kind}`;
        const alreadySent = await hasSentNotification(env.DB, now.iso, alertKey);
        if (!alreadySent) {
          await markNotificationSent(env.DB, now.iso, alertKey);
          const minsUntil = upcoming.startMins - now.currentMins;
          const deepLink = appBase
            ? upcoming.actionType === "goal"
              ? `${appBase}?tab=agenda&goal=${encodeURIComponent(upcoming.goalId)}`
              : upcoming.actionType === "tab"
                ? `${appBase}?tab=${encodeURIComponent(upcoming.targetTab)}`
                : `${appBase}?tab=agenda`
            : undefined;

          const actions = [];
          if (deepLink) {
            actions.push({ action: "view", label: "Open blok", url: deepLink });
          }
          if (upcoming.kind === "study" && upcoming.key && workerBase && env.APP_AUTH_TOKEN) {
            actions.push({
              action: "http",
              label: "Afronden",
              url: `${workerBase}/api/tasks/complete`,
              method: "POST",
              headers: {
                Authorization: `Bearer ${env.APP_AUTH_TOKEN}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ iso: now.iso, taskKey: upcoming.key }),
              clear: true,
            });
          }

          ctx.waitUntil(
            sendNtfyJson(env, {
              title: `Over ${minsUntil} min: ${upcoming.title}`,
              message: `${upcoming.start}–${upcoming.end} • ${upcoming.sub}`,
              priority: upcoming.kind === "study" ? 4 : 3,
              tags: upcoming.kind === "break" ? ["coffee"] : ["calendar"],
              click: deepLink,
              actions,
            })
          );
        }
      }
    }
  },
};
