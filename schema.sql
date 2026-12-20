CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  break_mins INTEGER NOT NULL DEFAULT 45,
  lead_mins INTEGER NOT NULL DEFAULT 10,
  subject_filter TEXT NOT NULL DEFAULT 'ALL',
  morning_brief_time TEXT NOT NULL DEFAULT '06:30',
  sound_enabled INTEGER NOT NULL DEFAULT 1,
  light_mode INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS schedule_days (
  iso_date TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  holiday INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  iso_date TEXT NOT NULL,
  title TEXT NOT NULL,
  sub TEXT NOT NULL DEFAULT '',
  start_hhmm TEXT NOT NULL,
  end_hhmm TEXT NOT NULL,
  UNIQUE(iso_date, title, start_hhmm)
);

CREATE INDEX IF NOT EXISTS idx_lessons_iso ON lessons(iso_date);

CREATE TABLE IF NOT EXISTS daily_state (
  iso_date TEXT PRIMARY KEY,
  goal_ids_json TEXT NOT NULL DEFAULT '["log-1","bwb-1"]',
  dayplan_json TEXT,
  source TEXT NOT NULL DEFAULT 'local',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS task_completions (
  iso_date TEXT NOT NULL,
  task_key TEXT NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (iso_date, task_key)
);

CREATE TABLE IF NOT EXISTS sent_notifications (
  iso_date TEXT NOT NULL,
  alert_key TEXT NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (iso_date, alert_key)
);

CREATE TABLE IF NOT EXISTS content_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL, -- 'school', 'sector', 'news'
  iso_date TEXT,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_content_type_created ON content_items(type, id DESC);

CREATE TABLE IF NOT EXISTS reflections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL, -- 'school', 'sector'
  topic TEXT NOT NULL,
  text TEXT NOT NULL,
  ai_feedback TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reflections_kind ON reflections(kind, id DESC);

-- Roosterdagen (15 dec 2026 t/m 22 jan 2027)
INSERT OR REPLACE INTO schedule_days (iso_date, label, weekday, holiday) VALUES
  ('2026-12-15', 'Dinsdag 15 december', 2, 0),
  ('2026-12-16', 'Woensdag 16 december', 3, 0),
  ('2026-12-17', 'Donderdag 17 december', 4, 0),
  ('2026-12-18', 'Vrijdag 18 december', 5, 0),
  ('2026-12-19', 'Zaterdag 19 december', 6, 0),
  ('2026-12-20', 'Zondag 20 december', 0, 0),
  ('2026-12-21', 'Maandag 21 december', 1, 1),
  ('2026-12-22', 'Dinsdag 22 december', 2, 1),
  ('2026-12-23', 'Woensdag 23 december', 3, 1),
  ('2026-12-24', 'Donderdag 24 december', 4, 1),
  ('2026-12-25', 'Vrijdag 25 december', 5, 1),
  ('2026-12-26', 'Zaterdag 26 december', 6, 1),
  ('2026-12-27', 'Zondag 27 december', 0, 1),
  ('2026-12-28', 'Maandag 28 december', 1, 1),
  ('2026-12-29', 'Dinsdag 29 december', 2, 1),
  ('2026-12-30', 'Woensdag 30 december', 3, 1),
  ('2026-12-31', 'Donderdag 31 december', 4, 1),
  ('2027-01-01', 'Vrijdag 1 januari', 5, 1),
  ('2027-01-02', 'Zaterdag 2 januari', 6, 1),
  ('2027-01-03', 'Zondag 3 januari', 0, 1),
  ('2027-01-04', 'Maandag 4 januari', 1, 0),
  ('2027-01-05', 'Dinsdag 5 januari', 2, 0),
  ('2027-01-06', 'Woensdag 6 januari', 3, 0),
  ('2027-01-07', 'Donderdag 7 januari', 4, 0),
  ('2027-01-08', 'Vrijdag 8 januari', 5, 0),
  ('2027-01-09', 'Zaterdag 9 januari', 6, 0),
  ('2027-01-10', 'Zondag 10 januari', 0, 0),
  ('2027-01-11', 'Maandag 11 januari', 1, 0),
  ('2027-01-12', 'Dinsdag 12 januari', 2, 0),
  ('2027-01-13', 'Woensdag 13 januari', 3, 0),
  ('2027-01-14', 'Donderdag 14 januari', 4, 0),
  ('2027-01-15', 'Vrijdag 15 januari', 5, 0),
  ('2027-01-16', 'Zaterdag 16 januari', 6, 0),
  ('2027-01-17', 'Zondag 17 januari', 0, 0),
  ('2027-01-18', 'Maandag 18 januari', 1, 0),
  ('2027-01-19', 'Dinsdag 19 januari', 2, 0),
  ('2027-01-20', 'Woensdag 20 januari', 3, 0),
  ('2027-01-21', 'Donderdag 21 januari', 4, 0),
  ('2027-01-22', 'Vrijdag 22 januari', 5, 0);

-- Lessen
INSERT OR IGNORE INTO lessons (iso_date, title, sub, start_hhmm, end_hhmm) VALUES
  ('2026-12-15', 'Project Interne Logistiek: Excursie', 'Peter van Schie • Extern', '08:30', '12:00'),
  ('2026-12-16', 'Interne logistiek en Kwaliteitsbeheer: HC', 'Marinus van Haaften', '10:00', '11:30'),
  ('2026-12-16', 'Project Interne Logistiek: WC', 'Peter van Schie', '12:00', '13:00'),
  ('2026-12-16', 'Interne logistiek en Kwaliteitsbeheer: WC', 'Peter van Schie', '13:00', '14:30'),
  ('2026-12-18', 'Nederlands extra lessen', 'Extra lesblok', '08:30', '10:00'),
  ('2026-12-18', 'Toetsinzage Marketing', 'Inzage', '10:00', '11:00'),
  ('2026-12-18', 'Engels 1: WC', 'Werkcollege', '11:00', '12:30'),
  ('2026-12-18', 'Bodem, water en bemesting: Practicum', 'Practicum', '13:00', '14:30'),
  ('2026-12-18', 'Bodem, water en bemesting: HC', 'Hoorcollege', '15:00', '16:30'),
  ('2027-01-05', 'TP individuele gesprekken', 'Begeleiding', '12:00', '13:00'),
  ('2027-01-05', 'Bodem, water en bemesting: HC', 'Hoorcollege', '14:00', '15:30'),
  ('2027-01-05', 'Interne logistiek en Kwaliteitsbeheer: HC', 'Hoorcollege', '15:30', '17:00'),
  ('2027-01-05', 'TP individuele gesprekken', 'Begeleiding', '17:00', '18:00'),
  ('2027-01-06', 'Bodem, water en bemesting: HC', 'Hoorcollege', '09:30', '11:00'),
  ('2027-01-06', 'Interne logistiek en Kwaliteitsbeheer: WC', 'Werkcollege', '11:00', '12:30'),
  ('2027-01-06', 'Project Interne Logistiek: WC', 'Werkcollege', '13:00', '14:00'),
  ('2027-01-07', 'TP individuele gesprekken', 'Begeleiding', '11:00', '13:00'),
  ('2027-01-07', 'Bodem, water en bemesting: Practicum', 'Practicum', '13:30', '15:00'),
  ('2027-01-07', 'Engels 1: WC', 'Werkcollege', '15:30', '17:30'),
  ('2027-01-11', 'Toets: Interne logistiek & Kwaliteitsbeheer', 'Schriftelijke toets', '12:00', '14:00'),
  ('2027-01-14', 'Engels 1: Hogeschooltaaltoets (BYOD)', 'Toets op eigen laptop', '12:00', '14:00'),
  ('2027-01-15', 'Toets: Bodem, water en bemesting (BYOD)', 'Toets • 100 punten', '12:00', '14:00'),
  ('2027-01-18', 'Engels 1: Presentaties / Gesprekken', 'Mondeling', '13:00', '16:30'),
  ('2027-01-19', 'Engels 1: Presentaties / Gesprekken', 'Mondeling', '09:00', '12:30'),
  ('2027-01-19', 'Project Teelt: Introductie', 'Nieuw project', '13:00', '14:30'),
  ('2027-01-19', 'Bodem, water en bemesting: Practicum Inhaal', 'Inhaalmoment', '14:30', '15:30'),
  ('2027-01-20', 'Project Interne Logistiek: Presentaties', 'Eindpresentatie', '10:00', '13:30'),
  ('2027-01-20', 'Symposium trends & Innoveren', 'Symposium', '14:00', '17:00'),
  ('2027-01-22', 'Engels 1: Presentaties / Gesprekken', 'Sessie 1', '08:30', '11:00'),
  ('2027-01-22', 'Engels 1: Presentaties / Gesprekken', 'Sessie 2', '11:30', '14:00'),
  ('2027-01-22', 'Engels 1: Presentaties / Gesprekken', 'Sessie 3', '15:00', '17:30');
