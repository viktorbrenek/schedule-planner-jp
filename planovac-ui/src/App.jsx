// Soubor: src/App.jsx
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Dashboard from './Dashboard';
import SchedulePlanner from './SchedulePlanner';
import RuleEditor from './RuleEditor'; // <-- NOVÝ IMPORT

function App() {
  return (
    <Routes>
      {/* Hlavní stránka (Nástěnka) */}
      <Route path="/" element={<Dashboard />} />
      
      {/* Stránka plánovače (Kalendář) */}
      <Route path="/schedule/:id" element={<SchedulePlanner />} />

      {/* NOVÁ STRÁNKA: Editor Pravidel */}
      <Route path="/schedule/:id/rules" element={<RuleEditor />} />
    </Routes>
  );
}

export default App;