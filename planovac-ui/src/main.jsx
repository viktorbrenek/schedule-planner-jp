// Soubor: src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom'; // <-- Importovali jsme router
import App from './App';
// import './index.css' // Můžete si nechat, pokud máte CSS

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* "Obalíme" celou aplikaci do routeru */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);