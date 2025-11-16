// Soubor: src/SchedulePlanner.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
// Improtujeme pomocníky z nové knihovny
import { getDaysInMonth, startOfMonth, eachDayOfInterval, endOfMonth, getDay, format } from 'date-fns';
import { cs } from 'date-fns/locale'; // Přidáme českou lokalizaci pro názvy dnů

const API_URL = 'http://localhost:4000/api';
const monthNames = {
  1: "Leden", 2: "Únor", 3: "Březen", 4: "Duben", 5: "Květen", 6: "Červen",
  7: "Červenec", 8: "Srpen", 9: "Září", 10: "Říjen", 11: "Listopad", 12: "Prosinec"
};

// Názvy dnů v týdnu pro hlavičku mřížky
const weekDays = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"];

function SchedulePlanner() {
  const { id } = useParams();

  // Stavy pro data
  const [schedule, setSchedule] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Stavy pro formulář nové směny
  const [formEmployee, setFormEmployee] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('08:30');
  const [formEndTime, setFormEndTime] = useState('17:00');

  // --- NOVÝ STAV ---
  // Pole, kam si uložíme všechny dny v měsíci
  const [daysInMonth, setDaysInMonth] = useState([]);

  // Načteme všechna potřebná data při startu stránky
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // 1. Načteme detaily plánu
        const scheduleRes = await fetch(`${API_URL}/schedules/${id}`);
        const scheduleData = await scheduleRes.json();
        setSchedule(scheduleData);
        // Nastavíme první den do formuláře
        const defaultDate = `${scheduleData.year}-${String(scheduleData.month).padStart(2, '0')}-01`;
        setFormDate(defaultDate);

        // --- NOVÁ LOGIKA PRO KALENDÁŘ ---
        // Vytvoříme objekt Date pro první den daného měsíce
        // (Měsíce v JavaScriptu jsou 0-11, proto schedule.month - 1)
        const startDate = new Date(scheduleData.year, scheduleData.month - 1, 1);
        const endDate = endOfMonth(startDate);
        
        // Funkce `eachDayOfInterval` nám vrátí pole všech dnů v měsíci
        const days = eachDayOfInterval({ start: startDate, end: endDate });
        setDaysInMonth(days);
        // --- KONEC NOVÉ LOGIKY ---

        // 2. Načteme všechny zaměstnance (pro dropdown)
        const employeesRes = await fetch(`${API_URL}/employees`);
        const employeesData = await employeesRes.json();
        setEmployees(employeesData);
        if (employeesData.length > 0) {
          setFormEmployee(employeesData[0].id);
        }

        // 3. Načteme všechny směny pro tento plán
        const shiftsRes = await fetch(`${API_URL}/schedules/${id}/shifts`);
        const shiftsData = await shiftsRes.json();
        setShifts(shiftsData);

      } catch (err) {
        console.error("Chyba při načítání dat plánu:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  // Funkce pro přidání nové směny (zůstává stejná)
  const handleShiftSubmit = async (e) => {
    e.preventDefault();
    const start_datetime = `${formDate}T${formStartTime}:00`;
    const end_datetime = `${formDate}T${formEndTime}:00`;
    
    const newShift = {
      employee_id: parseInt(formEmployee),
      schedule_id: parseInt(id),
      start_datetime: start_datetime,
      end_datetime: end_datetime,
    };

    try {
      const response = await fetch(`${API_URL}/shifts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newShift),
      });
      
      if(response.ok) {
        const savedShift = await response.json();
        setShifts([...shifts, savedShift]);
      } else {
        alert("Chyba při ukládání směny.");
      }
    } catch (err) {
      console.error("Chyba při odesílání směny:", err);
    }
  };

  // --- NOVÁ POMOCNÁ FUNKCE ---
  // Najde a vrátí všechny směny pro konkrétní den
  const getShiftsForDay = (day) => {
    const dayString = format(day, 'yyyy-MM-dd'); // např. "2025-12-01"
    
    return shifts.filter(shift => {
      // Porovnáváme jen YYYY-MM-DD část
      return shift.start_datetime.startsWith(dayString);
    });
  };

  // --- Zobrazení ---
  
  if (loading) {
    return <div>Načítám plán...</div>;
  }
  if (!schedule) {
    return <div>Plán nenalezen.</div>;
  }

  // Zjistíme, kterým dnem v týdnu měsíc začíná
  // getDay vrací 0 pro neděli, 1 pro pondělí...
  // My chceme, aby Pondělí bylo 0. (0-Pá, 5-So, 6-Ne)
  // (getDay(daysInMonth[0]) + 6) % 7; 
  // date-fns vrací 0 pro neděli, 1 pro pondělí...
  // pro náš CSS grid (který začíná pondělím) potřebujeme:
  // Po=1, Út=2, ... Ne=7
  let firstDayOfMonth = getDay(daysInMonth[0]);
  if (firstDayOfMonth === 0) firstDayOfMonth = 7; // Neděle je 0, my chceme 7
  
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {/* --- CSS STYLY PRO SAMOTNOU MŘÍŽKU --- */}
      {/* (Normálně by byly v .css souboru, ale pro jednoduchost jsou zde) */}
      <style>{`
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 5px;
          margin-top: 20px;
        }
        .grid-header {
          font-weight: bold;
          text-align: center;
          padding: 10px;
          background-color: #eee;
          border-radius: 4px;
        }
        .day-cell {
          border: 1px solid #ccc;
          border-radius: 4px;
          padding: 8px;
          min-height: 120px;
          background-color: #f9f9f9;
        }
        .day-cell.saturday { background-color: #fdeeee; }
        .day-cell.sunday { background-color: #fdeeee; }
        .day-cell-header {
          font-weight: bold;
          font-size: 1.1em;
        }
        .day-cell-header span {
          font-size: 0.8em;
          font-weight: normal;
          color: #555;
          margin-left: 8px;
        }
        .shift-item {
          background-color: #e2f3ff;
          border: 1px solid #bce0ff;
          border-radius: 4px;
          padding: 4px 6px;
          margin-top: 5px;
          font-size: 0.9em;
        }
      `}</style>

      <p><Link to="/">&larr; Zpět na nástěnku</Link></p>
      <h1>Plánovač: {monthNames[schedule.month]} {schedule.year}</h1>

      {/* --- Formulář pro přidání směny (zůstává) --- */}
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', background: '#fafafa' }}>
        <h2>Přidat směnu</h2>
        <form onSubmit={handleShiftSubmit}>
          {/* ... (formulář je stejný) ... */}
          <div>
              <label>Zaměstnanec: </label>
              <select value={formEmployee} onChange={(e) => setFormEmployee(e.target.value)}>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Datum: </label>
              <input 
                type="date" 
                value={formDate} 
                onChange={(e) => setFormDate(e.target.value)} 
              />
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Začátek: </label>
              <input 
                type="time" 
                value={formStartTime} 
                onChange={(e) => setFormStartTime(e.target.value)}
              />
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Konec: </label>
              <input 
                type="time" 
                value={formEndTime} 
                onChange={(e) => setFormEndTime(e.target.value)}
              />
            </div>
            <button type="submit" style={{ marginTop: '15px' }}>
              Uložit směnu
            </button>
        </form>
      </div>

      {/* --- NOVÝ VIZUÁLNÍ PLÁNOVAČ --- */}
      <div className="calendar-grid">
        {/* Hlavička tabulky */}
        {weekDays.map(day => (
          <div key={day} className="grid-header">{day}</div>
        ))}

        {/* Generujeme buňky kalendáře */}
        {daysInMonth.map((day, index) => {
          // Získáme všechny směny pro tento den
          const dayShifts = getShiftsForDay(day);
          
          // CSS třída pro víkendy
          const dayOfWeek = getDay(day); // 0 = Ne, 6 = So
          let dayClass = "day-cell";
          if (dayOfWeek === 6) dayClass += " saturday";
          if (dayOfWeek === 0) dayClass += " sunday";

          // První buňku musíme posunout na správné místo v týdnu
          const gridStyles = (index === 0) ? { gridColumnStart: firstDayOfMonth } : {};

          return (
            <div key={day.toString()} className={dayClass} style={gridStyles}>
              <div className="day-cell-header">
                {/* 1. */}
                {format(day, 'd.')} 
                {/* (Prosinec) */}
                <span>{index === 0 ? format(day, 'LLLL', { locale: cs }) : ''}</span>
              </div>
              
              {/* Vypíšeme směny pro tento den */}
              <div className="shifts-container">
                {dayShifts.length === 0 ? (
                  <p style={{color: '#888', fontSize: '0.8em'}}>Volno</p>
                ) : (
                  dayShifts.map(shift => (
                    <div key={shift.id} className="shift-item">
                      <strong>{shift.employee_name}</strong>: 
                      {format(new Date(shift.start_datetime), 'HH:mm')} - 
                      {format(new Date(shift.end_datetime), 'HH:mm')}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SchedulePlanner;