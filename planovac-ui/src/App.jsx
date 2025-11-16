// Soubor: src/App.jsx
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Dashboard from './Dashboard';
import SchedulePlanner from './SchedulePlanner';

function App() {
  return (
    <Routes>
      {/* Hlavní stránka (naše stará "App") */}
      <Route path="/" element={<Dashboard />} />
      
      {/* Nová stránka pro plánovač (všimněte si :id v adrese) */}
      <Route path="/schedule/:id" element={<SchedulePlanner />} />
    </Routes>
  );
}

export default App;