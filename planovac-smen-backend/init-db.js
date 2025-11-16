// Soubor: init-db.js
const db = require('./db');

const sqlCommands = `
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    max_monthly_hours INTEGER NOT NULL,
    max_weekly_hours INTEGER NOT NULL,
    contract_type TEXT
);

CREATE TABLE IF NOT EXISTS schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    
    -- PŘIDÁNO: Výchozí počet lidí, pokud není výjimka
    default_min_staff INTEGER DEFAULT 2 
);

CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL, 
    schedule_id INTEGER NOT NULL, 
    start_datetime TEXT NOT NULL,
    end_datetime TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES employees (id),
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
);

-- NOVÁ TABULKA: Požadavky / výjimky pro konkrétní dny
CREATE TABLE IF NOT EXISTS day_requirements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    schedule_id INTEGER NOT NULL,
    date TEXT NOT NULL, -- Datum ve formátu "YYYY-MM-DD"
    min_staff_required INTEGER NOT NULL,
    note TEXT, -- např. "Vánoční špička"
    
    FOREIGN KEY (schedule_id) REFERENCES schedules (id),
    -- Zajistí, že pro jeden den může být jen jeden záznam
    UNIQUE(schedule_id, date) 
);
`;

try {
  db.exec(sqlCommands);
  console.log('✅ Databáze úspěšně inicializována (přidána tabulka day_requirements).');
} catch (err) {
  console.error('Chyba při vytváření tabulek:', err.message);
}