// Soubor: src/SchedulePlanner.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { eachDayOfInterval, endOfMonth, getDay, format } from 'date-fns';
import { cs } from 'date-fns/locale';

const API_URL = 'http://localhost:4000/api';
const monthNames = { 1: "Leden", 2: "Únor", 3: "Březen", 4: "Duben", 5: "Květen", 6: "Červen", 7: "Červenec", 8: "Srpen", 9: "Září", 10: "Říjen", 11: "Listopad", 12: "Prosinec" };
const weekDays = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"];

function SchedulePlanner() {
  const { id } = useParams();

  // Stavy pro data
  const [schedule, setSchedule] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [daysInMonth, setDaysInMonth] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- NOVÝ STAV PRO CHYBY ---
  const [validationErrors, setValidationErrors] = useState([]);

  // Stavy pro formulář
  const [formEmployee, setFormEmployee] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('08:30');
  const [formEndTime, setFormEndTime] = useState('17:00');

  // Načteme VŠECHNA data při startu
  useEffect(() => {
    fetchData();
  }, [id]);
  
  // --- NOVÝ EFEKT: Spustí validaci pokaždé, když se změní směny ---
  useEffect(() => {
    // Nechceme validovat, dokud se vše nenačte
    if (!loading) {
      runValidation();
    }
  }, [shifts, requirements]); // Spustí se, když se změní směny NEBO požadavky

  const fetchData = async () => {
    try {
      setLoading(true);
      const [scheduleRes, employeesRes, shiftsRes, reqsRes] = await Promise.all([
        fetch(`${API_URL}/schedules/${id}`),
        fetch(`${API_URL}/employees`),
        fetch(`${API_URL}/schedules/${id}/shifts`),
        fetch(`${API_URL}/schedules/${id}/requirements`)
      ]);

      const scheduleData = await scheduleRes.json();
      setSchedule(scheduleData);
      const defaultDate = `${scheduleData.year}-${String(scheduleData.month).padStart(2, '0')}-01`;
      setFormDate(defaultDate);

      const startDate = new Date(scheduleData.year, scheduleData.month - 1, 1);
      const endDate = endOfMonth(startDate);
      setDaysInMonth(eachDayOfInterval({ start: startDate, end: endDate }));

      const employeesData = await employeesRes.json();
      setEmployees(employeesData);
      if (employeesData.length > 0) setFormEmployee(employeesData[0].id);

      const shiftsData = await shiftsRes.json();
      setShifts(shiftsData);

      const reqsData = await reqsRes.json();
      setRequirements(reqsData);

    } catch (err) { console.error("Chyba při načítání dat plánu:", err); } 
    finally { setLoading(false); }
  };
  
  // --- NOVÁ FUNKCE: Zavolá centrální validátor ---
  const runValidation = async () => {
    try {
      const response = await fetch(`${API_URL}/schedules/${id}/validation`);
      const data = await response.json();
      setValidationErrors(data.errors);
    } catch (err) {
      console.error("Chyba při spouštění validace:", err);
    }
  };

  // Funkce pro přidání směny
  const handleShiftSubmit = async (e) => {
    e.preventDefault();
    const start_datetime = `${formDate}T${formStartTime}:00`;
    const end_datetime = `${formDate}T${formEndTime}:00`;
    const newShift = { employee_id: parseInt(formEmployee), schedule_id: parseInt(id), start_datetime, end_datetime };

    try {
      const response = await fetch(`${API_URL}/shifts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newShift),
      });
      if(response.ok) {
        const savedShift = await response.json();
        // Aktualizujeme stav směn -> tím se AUTOMATICKY spustí `runValidation()`
        setShifts([...shifts, savedShift]); 
      } else { alert("Chyba při ukládání směny."); }
    } catch (err) { console.error("Chyba při odesílání směny:", err); }
  };

  // Funkce pro nastavení výjimky
  const handleSetRequirement = async (day, newRequirement) => {
    const dayString = format(day, 'yyyy-MM-dd');
    if (newRequirement < 0) newRequirement = 0; 
    try {
      const response = await fetch(`${API_URL}/day-requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: parseInt(id), date: dayString, min_staff_required: newRequirement })
      });
      if(response.ok) {
        // Znovu načteme požadavky -> tím se AUTOMATICKY spustí `runValidation()`
        const reqsRes = await fetch(`${API_URL}/schedules/${id}/requirements`);
        const reqsData = await reqsRes.json();
        setRequirements(reqsData);
      } else { alert("Chyba při ukládání požadavku."); }
    } catch (err) { console.error("Chyba při ukládání požadavku:", err); }
  };

  // Pomocné funkce pro zobrazení
  const findRequirementForDay = (day) => {
    const dayString = format(day, 'yyyy-MM-dd');
    return requirements.find(req => req.date === dayString);
  };
  const getShiftsForDay = (day) => {
    const dayString = format(day, 'yyyy-MM-dd');
    return shifts.filter(shift => shift.start_datetime.startsWith(dayString));
  };

  // --- Zobrazení ---
  
  if (loading) return <div>Načítám plán...</div>;
  if (!schedule) return <div>Plán nenalezen.</div>;

  let firstDayOfMonth = getDay(daysInMonth[0]);
  if (firstDayOfMonth === 0) firstDayOfMonth = 7;
  
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {/* --- CSS STYLY --- */}
      <style>{`
        .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; margin-top: 20px; }
        .grid-header { font-weight: bold; text-align: center; padding: 10px; background-color: #eee; border-radius: 4px; }
        .day-cell { border: 1px solid #ccc; border-radius: 4px; padding: 8px; min-height: 150px; background-color: #f9f9f9; display: flex; flex-direction: column; }
        .day-cell.saturday, .day-cell.sunday { background-color: #fdeeee; }
        .day-cell-header { font-weight: bold; font-size: 1.1em; }
        .shifts-container { flex-grow: 1; }
        .shift-item { background-color: #e2f3ff; border: 1px solid #bce0ff; border-radius: 4px; padding: 4px 6px; margin-top: 5px; font-size: 0.9em; }
        .day-status { font-size: 0.9em; padding: 5px; border-radius: 4px; margin-top: 10px; }
        .day-status.ok { background-color: #e6f7e6; }
        .day-status.error { background-color: #fdeeee; color: #a13232; font-weight: bold; }
        .req-control button { font-size: 1em; width: 25px; height: 25px; line-height: 20px; cursor: pointer; }
        
        /* --- NOVÝ PANEL CHYB --- */
        .validation-panel { background-color: #fffbe6; border: 1px solid #ffe58f; border-radius: 8px; padding: 15px; margin-bottom: 20px; }
        .validation-panel h2 { margin-top: 0; color: #d46b08; }
        .validation-panel li { color: #d46b08; margin-bottom: 5px; }
        .validation-panel.ok { background-color: #f6ffed; border: 1px solid #b7eb8f; }
        .validation-panel.ok h2 { color: #389e0d; }
      `}</style>

      <p>
        <Link to="/">&larr; Zpět na nástěnku</Link>
        <span style={{margin: '0 10px'}}>|</span>
        {/* NOVÝ ODKAZ */}
        <Link to={`/schedule/${id}/rules`} style={{fontWeight: 'bold'}}>
          Spravovat pravidla pro tento měsíc
        </Link>
      </p>
      <h1>Plánovač: {monthNames[schedule.month]} {schedule.year}</h1>

      {/* --- NOVÝ PANEL CHYB --- */}
      <div className={`validation-panel ${validationErrors.length === 0 ? 'ok' : 'error'}`}>
        {validationErrors.length === 0 ? (
          <h2>✅ Plán je v pořádku</h2>
        ) : (
          <>
            <h2>⚠️ Plán má {validationErrors.length} chyb:</h2>
            <ul>
              {validationErrors.map(err => (
                <li key={err.id}>{err.message}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* --- Formulář pro přidání směny (beze změny) --- */}
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', background: '#fafafa' }}>
        <h2>Přidat směnu</h2>
        <form onSubmit={handleShiftSubmit}>
           {/* ... (formulář je stejný) ... */}
           <div><label>Zaměstnanec: </label><select value={formEmployee} onChange={(e) => setFormEmployee(e.target.value)}>{employees.map(emp => (<option key={emp.id} value={emp.id}>{emp.name}</option>))}</select></div>
           <div style={{ marginTop: '10px' }}><label>Datum: </label><input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} /></div>
           <div style={{ marginTop: '10px' }}><label>Začátek: </label><input type="time" value={formStartTime} onChange={(e) => setFormStartTime(e.target.value)} /></div>
           <div style={{ marginTop: '10px' }}><label>Konec: </label><input type="time" value={formEndTime} onChange={(e) => setFormEndTime(e.target.value)} /></div>
           <button type="submit" style={{ marginTop: '15px' }}>Uložit směnu</button>
        </form>
      </div>

      {/* --- VIZUÁLNÍ PLÁNOVAČ --- */}
      <div className="calendar-grid">
        {weekDays.map(day => (<div key={day} className="grid-header">{day}</div>))}

        {daysInMonth.map((day, index) => {
          const dayShifts = getShiftsForDay(day);
          const dayRequirement = findRequirementForDay(day);
          const minStaff = dayRequirement ? dayRequirement.min_staff_required : schedule.default_min_staff;
          
          // Najdeme chybu pro TENTO den (pokud existuje)
          const dayError = validationErrors.find(err => err.id === `min_staff_${format(day, 'yyyy-MM-dd')}`);
          
          const dayOfWeek = getDay(day);
          let dayClass = "day-cell";
          if (dayOfWeek === 6) dayClass += " saturday";
          if (dayOfWeek === 0) dayClass += " sunday";
          const gridStyles = (index === 0) ? { gridColumnStart: firstDayOfMonth } : {};

          return (
            <div key={day.toString()} className={dayClass} style={gridStyles}>
              <div className="day-cell-header">{format(day, 'd.')} <span>{index === 0 ? format(day, 'LLLL', { locale: cs }) : ''}</span></div>
              <div className="shifts-container">
                {dayShifts.length === 0 ? (<p style={{color: '#888', fontSize: '0.8em'}}>Volno</p>) : (
                  dayShifts.map(shift => (
                    <div key={shift.id} className="shift-item">
                      <strong>{shift.employee_name}</strong>: 
                      {format(new Date(shift.start_datetime), 'HH:mm')} - 
                      {format(new Date(shift.end_datetime), 'HH:mm')}
                    </div>
                  ))
                )}
              </div>

              {/* Status v buňce (zjednodušený) */}
              <div className={`day-status ${dayError ? 'error' : 'ok'}`}>
                <div><strong>Stav: {dayShifts.length} / {minStaff}</strong></div>
                <div className="req-control" style={{marginTop: '5px'}}>
                  <button onClick={() => handleSetRequirement(day, minStaff - 1)}>-</button>
                  <button onClick={() => handleSetRequirement(day, minStaff + 1)}>+</button>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SchedulePlanner;