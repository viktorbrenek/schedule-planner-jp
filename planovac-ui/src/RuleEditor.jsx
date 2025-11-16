// Soubor: src/RuleEditor.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

const API_URL = 'http://localhost:4000/api';
const monthNames = { 1: "Leden", 2: "Únor", 3: "Březen", 4: "Duben", 5: "Květen", 6: "Červen", 7: "Červenec", 8: "Srpen", 9: "Září", 10: "Říjen", 11: "Listopad", 12: "Prosinec" };

function RuleEditor() {
  const { id } = useParams();
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Stav pro formulář
  const [formMinStaff, setFormMinStaff] = useState(2);
  const [saveStatus, setSaveStatus] = useState(''); // Pro zobrazení "Uloženo!"

  // Načteme data o plánu
  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/schedules/${id}`);
        const data = await res.json();
        setSchedule(data);
        setFormMinStaff(data.default_min_staff); // Nastavíme formulář
        setLoading(false);
      } catch (err) {
        console.error("Chyba při načítání plánu:", err);
        setLoading(false);
      }
    };
    fetchSchedule();
  }, [id]);

  // Funkce pro uložení změn
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveStatus('Ukládám...');
    
    try {
      const response = await fetch(`${API_URL}/schedules/${id}`, {
        method: 'PATCH', // Používáme PATCH pro částečnou úpravu
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          default_min_staff: parseInt(formMinStaff)
        })
      });

      if (response.ok) {
        setSaveStatus('✅ Uloženo!');
      } else {
        setSaveStatus('❌ Chyba při ukládání.');
      }
    } catch (err) {
      setSaveStatus('❌ Chyba sítě.');
      console.error("Chyba při ukládání:", err);
    }
  };

  if (loading) return <div>Načítám...</div>;
  if (!schedule) return <div>Plán nenalezen.</div>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <p>
        <Link to="/">&larr; Zpět na nástěnku</Link> | 
        <Link to={`/schedule/${id}`} style={{marginLeft: '10px'}}>Zpět na plánovač &rarr;</Link>
      </p>
      <h1>Správa Pravidel: {monthNames[schedule.month]} {schedule.year}</h1>
      
      <p>Zde si nastavíte parametry pro pravidla platná v tomto měsíci.</p>

      {/* --- BOX PRO PRAVIDLO 1 --- */}
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', marginTop: '20px' }}>
        <h2>Pravidlo: Minimální počet lidí</h2>
        <p>Nastaví výchozí počet lidí, kteří musí být přítomni každý den. (Jednotlivé dny můžete přepsat v plánovači tlačítky [+] a [-]).</p>
        
        <form onSubmit={handleSubmit}>
          <label style={{fontWeight: 'bold', fontSize: '1.1em'}}>
            Výchozí počet lidí na den: 
          </label>
          <input 
            type="number" 
            value={formMinStaff}
            onChange={(e) => {
              setFormMinStaff(e.target.value);
              setSaveStatus(''); // Vyčistíme status, pokud uživatel mění hodnotu
            }}
            min="0"
            style={{width: '60px', fontSize: '1.1em', marginLeft: '10px'}}
          />
          <button type="submit" style={{marginLeft: '15px', fontSize: '1em'}}>
            Uložit
          </button>
          <span style={{marginLeft: '15px', color: 'green'}}>{saveStatus}</span>
        </form>
      </div>

      {/* --- BOX PRO PRAVIDLO 2 --- */}
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', marginTop: '20px', backgroundColor: '#f9f9f9' }}>
        <h2>Pravidlo: Maximální týdenní hodiny</h2>
        <p>Kontroluje, zda zaměstnanec nepřekročil svůj týdenní limit.</p>
        <p><strong>Toto pravidlo je vždy aktivní.</strong></p>
        <p>Limity se nastavují pro každého zaměstnance individuálně na <Link to="/">Nástěnce</Link> v sekci "Správa zaměstnanců".</p>
      </div>

    </div>
  );
}

export default RuleEditor;