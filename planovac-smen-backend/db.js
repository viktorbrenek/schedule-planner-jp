// Soubor: db.js
const Database = require('better-sqlite3');

// 'plan.db' je název souboru, kam se bude vše ukládat.
// 'verbose: console.log' je skvělé pro vývoj, uvidíte v terminálu každé SQL.
const db = new Database('plan.db', { verbose: console.log });

// Toto je důležité pro výkon a správné chování
db.pragma('journal_mode = WAL');

// Exportujeme samotnou databázi
module.exports = db;