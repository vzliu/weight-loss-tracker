// Lightweight backend API for the “Lightweight Tracker” app.
// Uses Express for routes and SQLite for persistent storage.
// This is intentionally minimal: a single `entries` table stores both weight and meal logs.

const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'data.sqlite');

// Create or open the SQLite database file.
const db = new sqlite3.Database(DB_PATH);

// Set up the entries table and ensure schema is compatible with the frontend.
// The schema uses a discriminator column (`kind`) that is either 'weight' or 'meal'.
// This keeps the model simple while still allowing both entry types.
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('weight', 'meal')),
      calories INTEGER,
      weight REAL,
      note TEXT,
      meal_type TEXT
    )
  `);

  // If older DB files are missing the `meal_type` column, add it safely.
  // This is a harmless operation when the column already exists.
  db.run(`ALTER TABLE entries ADD COLUMN meal_type TEXT`, (err) => {
    if (err && !String(err.message).includes('duplicate column')) {
      console.error('Error ensuring meal_type column exists', err);
    }
  });
});

app.use(cors());
app.use(express.json());

// Health endpoint (useful for quick smoke tests or container health checks).
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Fetch all entries (weight + meal) sorted newest first.
// The frontend expects `mealType` to be returned as a camelCase field.
app.get('/api/entries', (req, res) => {
  db.all(
    'SELECT id, date, kind, calories, weight, note, meal_type as mealType FROM entries ORDER BY date DESC, id DESC',
    [],
    (err, rows) => {
      if (err) {
        console.error('Error fetching entries', err);
        return res.status(500).json({ error: 'Failed to fetch entries' });
      }
      res.json(rows);
    }
  );
});

// Create a new entry (weight or meal). The frontend posts payloads matching this schema.
app.post('/api/entries', (req, res) => {
  const { date, kind, calories, weight, note, mealType } = req.body;

  // Basic validation for required fields.
  if (!date || !kind || !['weight', 'meal'].includes(kind)) {
    return res
      .status(400)
      .json({ error: 'date and valid kind (weight|meal) are required' });
  }

  if (kind === 'weight' && (typeof weight !== 'number' || Number.isNaN(weight))) {
    return res.status(400).json({ error: 'weight (number) is required for weight entries' });
  }

  if (kind === 'meal') {
    if (typeof calories !== 'number' || Number.isNaN(calories)) {
      return res.status(400).json({ error: 'calories (number) is required for meal entries' });
    }
    if (!mealType || !['breakfast', 'lunch', 'dinner', 'snack'].includes(mealType)) {
      return res
        .status(400)
        .json({ error: 'mealType must be one of breakfast, lunch, dinner, snack' });
    }
  }

  const stmt = db.prepare(
    'INSERT INTO entries (date, kind, calories, weight, note, meal_type) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    date,
    kind,
    kind === 'meal' ? calories : null,
    kind === 'weight' ? weight : null,
    note || null,
    kind === 'meal' ? mealType : null,
    function (err) {
      if (err) {
        console.error('Error inserting entry', err);
        return res.status(500).json({ error: 'Failed to create entry' });
      }
      db.get(
        'SELECT id, date, kind, calories, weight, note, meal_type as mealType FROM entries WHERE id = ?',
        [this.lastID],
        (selectErr, row) => {
          if (selectErr) {
            console.error('Error fetching created entry', selectErr);
            return res.status(201).json({
              id: this.lastID,
              date,
              kind,
              calories,
              weight,
              note: note || null,
              mealType: kind === 'meal' ? mealType : null,
            });
          }
          res.status(201).json(row);
        }
      );
    }
  );
  stmt.finalize();
});

// Update an existing entry by id. Allows inline editing from the frontend.
app.put('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const { date, kind, calories, weight, note, mealType } = req.body;
  if (!date || !kind || !['weight', 'meal'].includes(kind)) {
    return res
      .status(400)
      .json({ error: 'date and valid kind (weight|meal) are required' });
  }

  if (kind === 'weight') {
    if (typeof weight !== 'number' || Number.isNaN(weight)) {
      return res.status(400).json({ error: 'weight (number) is required for weight entries' });
    }
  }

  if (kind === 'meal') {
    if (typeof calories !== 'number' || Number.isNaN(calories)) {
      return res.status(400).json({ error: 'calories (number) is required for meal entries' });
    }
    if (!mealType || !['breakfast', 'lunch', 'dinner', 'snack'].includes(mealType)) {
      return res
        .status(400)
        .json({ error: 'mealType must be one of breakfast, lunch, dinner, snack' });
    }
  }

  const stmt = db.prepare(
    `UPDATE entries
     SET date = ?, kind = ?, calories = ?, weight = ?, note = ?, meal_type = ?
     WHERE id = ?`
  );

  stmt.run(
    date,
    kind,
    kind === 'meal' ? calories : null,
    kind === 'weight' ? weight : null,
    note || null,
    kind === 'meal' ? mealType : null,
    id,
    function (err) {
      if (err) {
        console.error('Error updating entry', err);
        return res.status(500).json({ error: 'Failed to update entry' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Entry not found' });
      }

      db.get(
        'SELECT id, date, kind, calories, weight, note, meal_type as mealType FROM entries WHERE id = ?',
        [id],
        (selectErr, row) => {
          if (selectErr) {
            console.error('Error fetching updated entry', selectErr);
            return res.status(200).json({
              id,
              date,
              kind,
              calories,
              weight,
              note: note || null,
              mealType: kind === 'meal' ? mealType : null,
            });
          }
          res.json(row);
        }
      );
    }
  );

  stmt.finalize();
});

// Remove an entry by id.
// The frontend calls this when the user clicks the “✕” delete button.
app.delete('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const stmt = db.prepare('DELETE FROM entries WHERE id = ?');
  stmt.run(id, function (err) {
    if (err) {
      console.error('Error deleting entry', err);
      return res.status(500).json({ error: 'Failed to delete entry' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    res.status(204).send();
  });
  stmt.finalize();
});

app.listen(PORT, () => {
  console.log(`Backend API listening on http://localhost:${PORT}`);
});

