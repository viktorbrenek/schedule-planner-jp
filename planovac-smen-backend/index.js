// Soubor: index.js
const express = require('express');
const cors = require('cors');
const db = require('./db'); 

// Importujeme pomocníky pro práci s datumy (musíme je doinstalovat!)
const { eachWeekOfInterval, startOfWeek, endOfWeek, parseISO, differenceInMinutes, getDaysInMonth } = require('date-fns');

const app = express();
const port = 4000;

app.use(cors()); 
app.use(express.json()); 

// ... (všechny staré API funkce (GET /, employees, schedules, shifts, day-requirements) zůstávají beze změny) ...
app.get('/', (req, res) => { /* ... (kód z minula) ... */ res.send('<h1>Gratuluji, server běží!</h1>'); });
app.post('/api/employees', (req, res) => { /* ... (kód z minula) ... */ try { const { name, max_monthly_hours, max_weekly_hours, contract_type } = req.body; if (!name || !max_monthly_hours || !max_weekly_hours) { return res.status(400).json({ error: 'Chybí povinné údaje.' }); } const stmt = db.prepare( "INSERT INTO employees (name, max_monthly_hours, max_weekly_hours, contract_type) VALUES (?, ?, ?, ?)" ); const info = stmt.run(name, max_monthly_hours, max_weekly_hours, contract_type); const newEmployee = db.prepare("SELECT * FROM employees WHERE id = ?").get(info.lastInsertRowid); res.status(201).json(newEmployee); } catch (err) { console.error("CHYBA v POST /api/employees:", err.message); res.status(500).send('Server Error'); } });
app.get('/api/employees', (req, res) => { /* ... (kód z minula) ... */ try { const stmt = db.prepare("SELECT * FROM employees"); const employees = stmt.all(); res.status(200).json(employees); } catch (err) { console.error("CHYBA v GET /api/employees:", err.message); res.status(500).send('Server Error'); } });
app.post('/api/schedules', (req, res) => { /* ... (kód z minula) ... */ try { const { month, year } = req.body; const default_min_staff = req.body.default_min_staff || 2; if (!month || !year) { return res.status(400).json({ error: 'Chybí měsíc nebo rok.' }); } const existing = db.prepare("SELECT * FROM schedules WHERE month = ? AND year = ?").get(month, year); if (existing) { return res.status(409).json({ error: 'Plán pro tento měsíc již existuje.' }); } const stmt = db.prepare("INSERT INTO schedules (month, year, default_min_staff) VALUES (?, ?, ?)"); const info = stmt.run(month, year, default_min_staff); const newSchedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(info.lastInsertRowid); res.status(201).json(newSchedule); } catch (err) { console.error("CHYBA v POST /api/schedules:", err.message); res.status(500).send('Server Error'); } });
app.get('/api/schedules', (req, res) => { /* ... (kód z minula) ... */ try { const stmt = db.prepare("SELECT * FROM schedules ORDER BY year DESC, month DESC"); const schedules = stmt.all(); res.status(200).json(schedules); } catch (err) { console.error("CHYBA v GET /api/schedules:", err.message); res.status(500).send('Server Error'); } });
app.get('/api/schedules/:id', (req, res) => { /* ... (kód z minula) ... */ try { const { id } = req.params; const schedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(id); if (schedule) { res.status(200).json(schedule); } else { res.status(404).json({ error: "Plán nenalezen" }); } } catch (err) { console.error("CHYBA v GET /api/schedules/:id :", err.message); res.status(500).send('Server Error'); } });
app.get('/api/schedules/:id/shifts', (req, res) => { /* ... (kód z minula) ... */ try { const { id } = req.params; const sql = ` SELECT shifts.*, employees.name as employee_name FROM shifts JOIN employees ON employees.id = shifts.employee_id WHERE shifts.schedule_id = ? ORDER BY shifts.start_datetime `; const shifts = db.prepare(sql).all(id); res.status(200).json(shifts); } catch (err) { console.error("CHYBA v GET /api/schedules/:id/shifts :", err.message); res.status(500).send('Server Error'); } });
app.post('/api/shifts', (req, res) => { /* ... (kód z minula) ... */ try { const { employee_id, schedule_id, start_datetime, end_datetime } = req.body; if (!employee_id || !schedule_id || !start_datetime || !end_datetime) { return res.status(400).json({ error: 'Chybí povinné údaje pro směnu.' }); } const stmt = db.prepare( "INSERT INTO shifts (employee_id, schedule_id, start_datetime, end_datetime) VALUES (?, ?, ?, ?)" ); const info = stmt.run(employee_id, schedule_id, start_datetime, end_datetime); const newShift = db.prepare( "SELECT shifts.*, employees.name as employee_name FROM shifts JOIN employees ON employees.id = shifts.employee_id WHERE shifts.id = ?" ).get(info.lastInsertRowid); res.status(201).json(newShift); } catch (err) { console.error("CHYBA v POST /api/shifts:", err.message); res.status(500).send('Server Error'); } });
app.get('/api/schedules/:id/requirements', (req, res) => { /* ... (kód z minula) ... */ try { const { id } = req.params; const requirements = db.prepare("SELECT * FROM day_requirements WHERE schedule_id = ?").all(id); res.status(200).json(requirements); } catch (err) { console.error("CHYBA v GET /api/schedules/:id/requirements :", err.message); res.status(500).send('Server Error'); } });
app.post('/api/day-requirements', (req, res) => { /* ... (kód z minula) ... */ try { const { schedule_id, date, min_staff_required } = req.body; if (!schedule_id || !date || !min_staff_required) { return res.status(400).json({ error: 'Chybí povinné údaje (schedule_id, date, min_staff_required).' }); } const sql = ` INSERT INTO day_requirements (schedule_id, date, min_staff_required) VALUES (?, ?, ?) ON CONFLICT(schedule_id, date) DO UPDATE SET min_staff_required = excluded.min_staff_required RETURNING * `; const stmt = db.prepare(sql); const newReq = stmt.get(schedule_id, date, min_staff_required); res.status(201).json(newReq); } catch (err) { console.error("CHYBA v POST /api/day-requirements:", err.message); res.status(500).send('Server Error'); } });

// -----------------------------------------------------------------
// -------- 6. NOVÝ CENTRÁLNÍ VALIDÁTOR (RULE ENGINE) --------
// -----------------------------------------------------------------
app.get('/api/schedules/:id/validation', async (req, res) => {
  try {
    const { id } = req.params;
    let allErrors = []; // Sem budeme sbírat chyby

    // 1. Načteme VŠECHNA data potřebná pro validaci
    const schedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(id);
    if (!schedule) {
      return res.status(404).json({ error: "Plán pro validaci nenalezen." });
    }

    const employees = db.prepare("SELECT * FROM employees").all();
    const requirements = db.prepare("SELECT * FROM day_requirements WHERE schedule_id = ?").all(id);
    const shifts = db.prepare("SELECT * FROM shifts WHERE schedule_id = ?").all(id);

    // Vytvoříme si mapy pro snadnější přístup
    const employeesMap = new Map(employees.map(e => [e.id, e]));
    const requirementsMap = new Map(requirements.map(r => [r.date, r]));

    // 2. Spustíme jednotlivé validátory
    // (V budoucnu by se tento seznam pravidel načítal z DB)
    allErrors.push(...validateMinStaff(schedule, shifts, requirementsMap));
    allErrors.push(...validateMaxWeeklyHours(schedule, shifts, employeesMap));
    // allErrors.push(...validateMaxMonthlyHours(schedule, shifts, employeesMap));
    // allErrors.push(...validateConsecutiveDaysOff(schedule, shifts, employeesMap));

    // 3. Vrátíme seznam chyb
    res.status(200).json({ errors: allErrors });

  } catch (err) {
    console.error("CHYBA v GET /api/schedules/:id/validation :", err.message);
    res.status(500).send('Server Error');
  }
});
/**
 * Toto je náš nový centrální validátor.
 * Načte všechna data a postupně na ně aplikuje všechna pravidla.
 * Vrací seznam všech nalezených chyb.
 */
// -----------------------------------------------------------------
// -------- 7. NOVÁ API FUNKCE PRO ÚPRAVU PLÁNU --------
// -----------------------------------------------------------------

// Cíl: Upravit nastavení existujícího plánu (např. změnit default_min_staff)
app.patch('/api/schedules/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { default_min_staff } = req.body; // Čekáme, že nám frontend pošle toto

    if (!default_min_staff) {
      return res.status(400).json({ error: 'Chybí údaj default_min_staff' });
    }

    const stmt = db.prepare(
      "UPDATE schedules SET default_min_staff = ? WHERE id = ?"
    );
    const info = stmt.run(default_min_staff, id);

    if (info.changes > 0) {
      // Pokud se úprava povedla, pošleme zpět aktualizovaný plán
      const updatedSchedule = db.prepare("SELECT * FROM schedules WHERE id = ?").get(id);
      res.status(200).json(updatedSchedule);
    } else {
      res.status(404).json({ error: 'Plán k aktualizaci nenalezen.' });
    }

  } catch (err) {
    console.error("CHYBA v PATCH /api/schedules/:id:", err.message);
    res.status(500).send('Server Error');
  }
});

// ... (zbytek souboru s validátory a app.listen() následuje) ...

// --- PRAVIDLO 1: Minimální počet lidí na den ---
function validateMinStaff(schedule, allShifts, requirementsMap) {
  const errors = [];
  const daysInMonth = getDaysInMonth(new Date(schedule.year, schedule.month - 1));

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${schedule.year}-${String(schedule.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    // Najdeme požadavek (buď výjimku, nebo default)
    const requirement = requirementsMap.get(dateStr);
    const minStaff = requirement ? requirement.min_staff_required : schedule.default_min_staff;
    
    // Najdeme směny pro ten den
    const shiftsOnDay = allShifts.filter(s => s.start_datetime.startsWith(dateStr)).length;
    
    if (shiftsOnDay < minStaff) {
      errors.push({
        id: `min_staff_${dateStr}`, // Unikátní ID chyby
        type: 'MinStaff',
        message: `Den ${day}.${schedule.month}. nemá dostatečné pokrytí. (Požadavek: ${minStaff}, Realita: ${shiftsOnDay})`
      });
    }
  }
  return errors;
}

// --- PRAVIDLO 2: Maximální týdenní hodiny ---
function validateMaxWeeklyHours(schedule, allShifts, employeesMap) {
  const errors = [];
  // Vytvoříme si objekt, kam budeme sčítat hodiny
  // { employee_id: { week_1: 0, week_2: 0, ... } }
  const weeklyHours = {};
  
  // Definujeme, že týden začíná v Pondělí
  const options = { weekStartsOn: 1 };
  const firstDay = new Date(schedule.year, schedule.month - 1, 1);
  const lastDay = new Date(schedule.year, schedule.month, 0);
  
  // Získáme pole všech týdnů v měsíci
  const weeks = eachWeekOfInterval({ start: firstDay, end: lastDay }, options);

  for (const shift of allShifts) {
    const employee = employeesMap.get(shift.employee_id);
    if (!employee) continue;

    const shiftStart = parseISO(shift.start_datetime);
    const shiftEnd = parseISO(shift.end_datetime);
    
    // Najdeme, do kterého týdne (z našeho pole) směna patří
    const weekIndex = weeks.findIndex(weekStart => {
      const weekEnd = endOfWeek(weekStart, options);
      return shiftStart >= weekStart && shiftStart <= weekEnd;
    });
    if (weekIndex === -1) continue; // Směna je mimo náš rozsah (nemělo by se stát)
    
    // Spočítáme délku směny v hodinách
    const shiftMinutes = differenceInMinutes(shiftEnd, shiftStart);
    const shiftHours = shiftMinutes / 60;
    
    // Přičteme hodiny k danému zaměstnanci a týdnu
    if (!weeklyHours[employee.id]) weeklyHours[employee.id] = {};
    if (!weeklyHours[employee.id][weekIndex]) weeklyHours[employee.id][weekIndex] = 0;
    
    weeklyHours[employee.id][weekIndex] += shiftHours;
  }
  
  // Teď projdeme všechny sečtené hodiny a porovnáme je s limity
  for (const [employeeId, weeksData] of Object.entries(weeklyHours)) {
    const employee = employeesMap.get(parseInt(employeeId));
    
    for (const [weekIndex, totalHours] of Object.entries(weeksData)) {
      if (totalHours > employee.max_weekly_hours) {
        errors.push({
          id: `max_week_${employeeId}_${weekIndex}`, // Unikátní ID chyby
          type: 'MaxWeeklyHours',
          message: `${employee.name} překročil(a) týdenní limit (${employee.max_weekly_hours}h) v týdnu od ${format(weeks[weekIndex], 'd.M.')}. (Má: ${totalHours.toFixed(1)}h)`
        });
      }
    }
  }
  
  return errors;
}

// -----------------------------------------------------------------
// -------- SPUŠTĚNÍ SERVERU --------
// -----------------------------------------------------------------
app.listen(port, () => {
  console.log(`🚀 Backend server běží lokálně na http://localhost:${port}`);
  console.log('Databáze běží v souboru "plan.db"');
});