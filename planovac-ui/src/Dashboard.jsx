// Soubor: src/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom'; // <-- IMPORT PRO ODKAZY

const API_URL = 'http://localhost:4000/api';

const monthNames = {
  1: "Leden", 2: "Únor", 3: "Březen", 4: "Duben", 5: "Květen", 6: "Červen",
  7: "Červenec", 8: "Srpen", 9: "Září", 10: "Říjen", 11: "Listopad", 12: "Prosinec"
};

function Dashboard() { // Přejmenovali jsme komponentu na "Dashboard"
  // ... (všechny stavy a funkce z minula zůstávají stejné) ...
  const [employees, setEmployees] = useState([]);
  const [formName, setFormName] = useState('');
  const [formMonthlyHours, setFormMonthlyHours] = useState('');
  const [formWeeklyHours, setFormWeeklyHours] = useState('');
  const [formContract, setFormContract] = useState('HPP');
  const [schedules, setSchedules] = useState([]);
  const [formMonth, setFormMonth] = useState(new Date().getMonth() + 1);
  const [formYear, setFormYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchEmployees();
    fetchSchedules();
  }, []);

  const fetchEmployees = async () => { /* ... (stejná funkce) ... */ 
    try {
      const response = await fetch(`${API_URL}/employees`);
      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      console.error('Chyba při načítání zaměstnanců:', err);
    }
  };
  const handleEmployeeSubmit = async (e) => { /* ... (stejná funkce) ... */ 
    e.preventDefault();
    const newEmployee = {
      name: formName,
      max_monthly_hours: parseInt(formMonthlyHours),
      max_weekly_hours: parseInt(formWeeklyHours),
      contract_type: formContract,
    };
    try {
      const response = await fetch(`${API_URL}/employees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmployee),
      });
      if (response.ok) {
        setFormName('');
        setFormMonthlyHours('');
        setFormWeeklyHours('');
        fetchEmployees(); 
      } else {
        alert('Chyba při ukládání zaměstnance.');
      }
    } catch (err) {
      console.error('Chyba při odesílání formuláře:', err);
    }
  };
  const fetchSchedules = async () => { /* ... (stejná funkce) ... */ 
    try {
      const response = await fetch(`${API_URL}/schedules`);
      const data = await response.json();
      setSchedules(data);
    } catch (err) {
      console.error('Chyba při načítání plánů:', err);
    }
  };
  const handleScheduleSubmit = async (e) => { /* ... (stejná funkce) ... */ 
    e.preventDefault();
    const newSchedule = {
      month: parseInt(formMonth),
      year: parseInt(formYear),
    };
    try {
      const response = await fetch(`${API_URL}/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSchedule),
      });
      if (response.status === 409) {
        alert('Plán pro tento měsíc a rok již existuje.');
      } else if (response.ok) {
        fetchSchedules(); 
      } else {
        alert('Chyba při vytváření plánu.');
      }
    } catch (err) {
      console.error('Chyba při odesílání formuláře:', err);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Plánovač směn - Nástěnka</h1>
      <hr />

      {/* ------ SEKCE 1: SPRÁVA PLÁNŮ ------ */}
      <div style={{ display: 'flex', gap: '40px' }}>
        <div>
          <h2>Vytvořit nový plán</h2>
          <form onSubmit={handleScheduleSubmit} style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
            {/* ... (stejný formulář) ... */}
            <div>
              <label>Měsíc: </label>
              <select value={formMonth} onChange={(e) => setFormMonth(e.target.value)}>
                {Object.entries(monthNames).map(([num, name]) => (
                  <option key={num} value={num}>{name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Rok: </label>
              <input type="number" value={formYear} onChange={(e) => setFormYear(e.target.value)} min="2020" max="2040" />
            </div>
            <button type="submit" style={{ marginTop: '15px' }}>
              Vytvořit plán
            </button>
          </form>
        </div>
        <div>
          <h2>Existující plány</h2>
          {schedules.length === 0 ? (
            <p>Zatím neexistují žádné plány.</p>
          ) : (
            <table border="1" cellPadding="5" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Plán</th>
                  <th>Akce</th>
                </tr>
              </thead>
              <tbody>
                    {schedules.map((s) => (
                      <tr key={s.id}>
                        <td>{monthNames[s.month]} {s.year}</td>
                        <td>
                          {/* Odkaz na plánovač */}
                          <Link to={`/schedule/${s.id}`}>
                            <button>Otevřít plánovač</button>
                          </Link>
                        </td>
                        <td>
                          {/* NOVÝ ODKAZ NA EDITOR PRAVIDEL */}
                          <Link to={`/schedule/${s.id}/rules`}>
                            <button style={{backgroundColor: '#eee'}}>Spravovat pravidla</button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
            </table>
          )}
        </div>
      </div>

      <hr style={{ margin: '30px 0' }} />

      {/* ------ SEKCE 2: SPRÁVA ZAMĚSTNANCŮ ------ */}
      <div style={{ display: 'flex', gap: '40px' }}>
        {/* ... (celá sekce zaměstnanců je úplně stejná) ... */}
        <div>
          <h2>Přidat nového zaměstnance</h2>
          <form onSubmit={handleEmployeeSubmit} style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
            <div>
              <label>Jméno: </label>
              <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} required />
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Max. hodin měsíčně: </label>
              <input type="number" value={formMonthlyHours} onChange={(e) => setFormMonthlyHours(e.target.value)} required />
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Max. hodin týdně: </label>
              <input type="number" value={formWeeklyHours} onChange={(e) => setFormWeeklyHours(e.target.value)} required />
            </div>
            <div style={{ marginTop: '10px' }}>
              <label>Typ úvazku: </label>
              <select value={formContract} onChange={(e) => setFormContract(e.target.value)}>
                <option value="HPP">HPP</option>
                <option value="Brigáda">Brigáda</option>
              </select>
            </div>
            <button type="submit" style={{ marginTop: '15px' }}>
              Uložit zaměstnance
            </button>
          </form>
        </div>
        <div>
          <h2>Seznam zaměstnanců</h2>
          <table border="1" cellPadding="5" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Jméno</th>
                <th>Max. Měsíc</th>
                <th>Max. Týden</th>
                <th>Úvazek</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.id}</td>
                  <td>{emp.name}</td>
                  <td>{emp.max_monthly_hours}h</td>
                  <td>{emp.max_weekly_hours}h</td>
                  <td>{emp.contract_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard; // Exportujeme komponentu