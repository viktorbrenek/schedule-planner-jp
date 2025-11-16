// Soubor: index.js
const express = require('express');
const cors = require('cors');
const db = require('./db'); 

const app = express();
const port = 4000;

app.use(cors()); 
app.use(express.json()); 

// ... (všechny staré API funkce pro / a /api/employees necháváme) ...
app.get('/', (req, res) => {
  res.send('<h1>Gratuluji, server běží!</h1>');
});
app.post('/api/employees', (req, res) => {
  try {
    const { name, max_monthly_hours, max_weekly_hours, contract_type } = req.body;
    if (!name || !max_monthly_hours || !max_weekly_hours) {
      return res.status(400).json({ error: 'Chybí povinné údaje.' });
    }
    const stmt = db.prepare(
      "INSERT INTO employees (name, max_monthly_hours, max_weekly_hours, contract_type) VALUES (?, ?, ?, ?)"
    );
    const info = stmt.run(name, max_monthly_hours, max_weekly_hours, contract_type);
    const newEmployee = db.prepare("SELECT * FROM employees WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(newEmployee);
  } catch (err) {
    console.error("CHYBA v POST /api/employees:", err.message);
    res.status(500).send('Server Error');
  }
});
app.get('/api/employees', (req, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM employees");
    const employees = stmt.all();
    res.status(200).json(employees);
  } catch (err) {
    console.error("CHYBA v GET /api/employees:", err.message);
    res.status(500).send('Server Error');
  }
});
app.post('/api/schedules', (req, res) => {
  try {
    const { month, year } = req.body;
    if (!month || !year) {
      return res.status(400).json({ error: 'Chybí měsíc nebo rok.' });
    }
    const existing = db.prepare("SELECT * FROM schedules WHERE month = ? AND year = ?").get(month, year);
    if (existing) {
      return res.status(409).json({ error: 'Plán pro tento měsíc již existuje.' });
    }
    const stmt = db.prepare("INSERT INTO schedules (month, year) VALUES (?, ?)");
    const info = stmt.run(month, year);
    const newSchedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(newSchedule);
  } catch (err) {
    console.error("CHYBA v POST /api/schedules:", err.message);
    res.status(500).send('Server Error');
  }
});
app.get('/api/schedules', (req, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM schedules ORDER BY year DESC, month DESC");
    const schedules = stmt.all();
    res.status(200).json(schedules);
  } catch (err) {
    console.error("CHYBA v GET /api/schedules:", err.message);
    res.status(500).send('Server Error');
  }
});

// -----------------------------------------------------------------
// -------- 4. NOVÉ API FUNKCE PRO PLÁNOVAČ --------
// -----------------------------------------------------------------

// Cíl: Získat detaily JEDNOHO plánu (podle :id v adrese)
app.get('/api/schedules/:id', (req, res) => {
  try {
    const { id } = req.params; // Získáme ID z adresy
    const schedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(id);
    
    if (schedule) {
      res.status(200).json(schedule);
    } else {
      res.status(404).json({ error: "Plán nenalezen" });
    }
  } catch (err) {
    console.error("CHYBA v GET /api/schedules/:id :", err.message);
    res.status(500).send('Server Error');
  }
});

// Cíl: Získat VŠECHNY směny pro JEDEN plán
app.get('/api/schedules/:id/shifts', (req, res) => {
  try {
    const { id } = req.params;
    
    // Použijeme JOIN, abychom rovnou získali jméno zaměstnance
    const sql = `
      SELECT shifts.*, employees.name as employee_name 
      FROM shifts
      JOIN employees ON employees.id = shifts.employee_id
      WHERE shifts.schedule_id = ?
      ORDER BY shifts.start_datetime
    `;
    const shifts = db.prepare(sql).all(id);
    res.status(200).json(shifts);
    
  } catch (err) {
    console.error("CHYBA v GET /api/schedules/:id/shifts :", err.message);
    res.status(500).send('Server Error');
  }
});

// Cíl: Vytvořit novou směnu
app.post('/api/shifts', (req, res) => {
  try {
    const { employee_id, schedule_id, start_datetime, end_datetime } = req.body;
    if (!employee_id || !schedule_id || !start_datetime || !end_datetime) {
      return res.status(400).json({ error: 'Chybí povinné údaje pro směnu.' });
    }

    // Zde bude v budoucnu Váš "Rule Engine" (Validátor)
    // Např. Zkontrolovat, jestli zaměstnanec nemá moc hodin, atd.
    // Prozatím jen uložíme...

    const stmt = db.prepare(
      "INSERT INTO shifts (employee_id, schedule_id, start_datetime, end_datetime) VALUES (?, ?, ?, ?)"
    );
    const info = stmt.run(employee_id, schedule_id, start_datetime, end_datetime);
    
    // Načteme novou směnu i se jménem a pošleme ji zpět
    const newShift = db.prepare(
      "SELECT shifts.*, employees.name as employee_name FROM shifts JOIN employees ON employees.id = shifts.employee_id WHERE shifts.id = ?"
    ).get(info.lastInsertRowid);

    res.status(201).json(newShift);
  } catch (err) {
    console.error("CHYBA v POST /api/shifts:", err.message);
    res.status(500).send('Server Error');
  }
});


// -----------------------------------------------------------------
// -------- SPUŠTĚNÍ SERVERU --------
// -----------------------------------------------------------------
app.listen(port, () => {
  console.log(`🚀 Backend server běží lokálně na http://localhost:${port}`);
  console.log('Databáze běží v souboru "plan.db"');
});