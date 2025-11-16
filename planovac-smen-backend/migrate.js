// Soubor: migrate.js
// Tento skript spustíte jen JEDNOU, aby opravil databázi.
const db = require('./db');

const migrationQuery = `
  ALTER TABLE schedules
  ADD COLUMN default_min_staff INTEGER DEFAULT 2
`;

try {
  db.exec(migrationQuery);
  console.log('✅ MIGRAČNÍ SKRIPT ÚSPĚŠNÝ: Sloupec "default_min_staff" byl přidán do tabulky "schedules".');
} catch (err) {
  // Pokud sloupec už náhodou existuje, nic se neděje
  if (err.message.includes("duplicate column name")) {
    console.log('⚠️ Sloupec "default_min_staff" již existuje. Není třeba nic dělat.');
  } else {
    console.error('Chyba při migraci databáze:', err.message);
  }
}