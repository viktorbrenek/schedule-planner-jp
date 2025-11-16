// Soubor: init-db.js
const db = require('./db');

const sqlCommands = `
-- Ponecháme tabulku zaměstnanců
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    max_monthly_hours INTEGER NOT NULL,
    max_weekly_hours INTEGER NOT NULL,
    contract_type TEXT
);

-- NOVÁ TABULKA: Plánovací dokument (např. "Prosinec 2025")
CREATE TABLE IF NOT EXISTS schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month INTEGER NOT NULL, -- 1-12
    year INTEGER NOT NULL,  -- např. 2025
    
    -- Toto přidáme později, ale ať je tabulka připravená
    default_min_staff INTEGER DEFAULT 2, 
    opening_time TEXT DEFAULT '08:30',
    closing_time TEXT DEFAULT '21:00'
);

-- NOVÁ TABULKA: Konkrétní směny (Anna N. 1.12. 8:30-17:00)
CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    
    -- Odkaz na zaměstnance
    employee_id INTEGER NOT NULL, 
    -- Odkaz na plán (ke kterému měsíci směna patří)
    schedule_id INTEGER NOT NULL, 
    
    start_datetime TEXT NOT NULL, -- Uložíme jako text v ISO formátu (např. "2025-12-01T08:30:00")
    end_datetime TEXT NOT NULL,   -- např. "2025-12-01T17:00:00"

    FOREIGN KEY (employee_id) REFERENCES employees (id),
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
);
`;

// Spustíme všechny příkazy najednou
try {
  db.exec(sqlCommands);
  console.log('✅ Databáze úspěšně inicializována (tabulky employees, schedules, shifts).');
} catch (err) {
  console.error('Chyba při vytváření tabulek:', err.message);
}