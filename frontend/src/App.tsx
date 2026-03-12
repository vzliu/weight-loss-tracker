import { useEffect, useMemo, useState } from 'react';
import './App.css';

type EntryKind = 'weight' | 'meal';

type Entry = {
  id: number;
  date: string;
  kind: EntryKind;
  calories: number | null;
  weight: number | null;
  note: string | null;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null;
};

const API_BASE_URL = 'http://localhost:4000';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

type View = 'weight' | 'calories';

type FoodEstimate = {
  name: string;
  keywords: string[];
  caloriesPerUnit: number;
  unitLabel: string;
};

// A simple lookup table for common foods to provide quick calorie estimates based on user input.
//Ideally, in future would use external API or a more comprehensive database, but this serves as a basic starting point for common items.
const FOOD_LOOKUP: FoodEstimate[] = [
  { name: 'Egg (large)', keywords: ['egg'], caloriesPerUnit: 78, unitLabel: 'per egg' },
  {
    name: 'Banana (medium)',
    keywords: ['banana'],
    caloriesPerUnit: 105,
    unitLabel: 'per banana',
  },
  {
    name: 'Apple (medium)',
    keywords: ['apple'],
    caloriesPerUnit: 95,
    unitLabel: 'per apple',
  },
  {
    name: 'Cooked white rice',
    keywords: ['rice', 'white rice'],
    caloriesPerUnit: 130,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Cooked brown rice',
    keywords: ['brown rice'],
    caloriesPerUnit: 123,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Chicken breast (cooked, skinless)',
    keywords: ['chicken breast', 'chicken'],
    caloriesPerUnit: 165,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Salmon (cooked)',
    keywords: ['salmon'],
    caloriesPerUnit: 208,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Oatmeal (cooked)',
    keywords: ['oatmeal', 'oats'],
    caloriesPerUnit: 150,
    unitLabel: 'per cup cooked',
  },
  {
    name: 'Whole wheat bread slice',
    keywords: ['bread', 'toast'],
    caloriesPerUnit: 80,
    unitLabel: 'per slice',
  },
  {
    name: 'Avocado (half)',
    keywords: ['avocado'],
    caloriesPerUnit: 120,
    unitLabel: 'per half avocado',
  },
  {
    name: 'Greek yogurt (plain)',
    keywords: ['greek yogurt', 'yogurt'],
    caloriesPerUnit: 100,
    unitLabel: 'per 170g cup',
  },
  {
    name: 'Almonds',
    keywords: ['almonds', 'nuts'],
    caloriesPerUnit: 160,
    unitLabel: 'per 28g handful',
  },
  {
    name: 'Peanut butter',
    keywords: ['peanut butter'],
    caloriesPerUnit: 190,
    unitLabel: 'per 2 tbsp',
  },
  {
    name: 'Olive oil',
    keywords: ['olive oil', 'oil'],
    caloriesPerUnit: 120,
    unitLabel: 'per tbsp',
  },
  {
    name: 'Broccoli (cooked)',
    keywords: ['broccoli'],
    caloriesPerUnit: 55,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Carrots (raw)',
    keywords: ['carrot', 'carrots'],
    caloriesPerUnit: 25,
    unitLabel: 'per medium carrot',
  },
  {
    name: 'Mixed salad (no dressing)',
    keywords: ['salad', 'greens'],
    caloriesPerUnit: 20,
    unitLabel: 'per cup',
  },
  {
    name: 'Cheddar cheese',
    keywords: ['cheddar', 'cheese'],
    caloriesPerUnit: 110,
    unitLabel: 'per 28g slice',
  },
  {
    name: 'Pasta (cooked)',
    keywords: ['pasta', 'spaghetti'],
    caloriesPerUnit: 200,
    unitLabel: 'per cup cooked',
  },
  {
    name: 'Ground beef (cooked)',
    keywords: ['ground beef', 'beef'],
    caloriesPerUnit: 230,
    unitLabel: 'per 100g cooked',
  },
  {
    name: 'Tofu (firm)',
    keywords: ['tofu'],
    caloriesPerUnit: 75,
    unitLabel: 'per 100g',
  },
  {
    name: 'Black beans (canned, drained)',
    keywords: ['black beans', 'beans'],
    caloriesPerUnit: 110,
    unitLabel: 'per 130g serving',
  },
  {
    name: 'Lentils (cooked)',
    keywords: ['lentils'],
    caloriesPerUnit: 115,
    unitLabel: 'per cup cooked',
  },
  {
    name: 'Orange (medium)',
    keywords: ['orange'],
    caloriesPerUnit: 62,
    unitLabel: 'per orange',
  },
  {
    name: 'Strawberries',
    keywords: ['strawberries', 'strawberry'],
    caloriesPerUnit: 50,
    unitLabel: 'per cup halves',
  },
  {
    name: 'Blueberries',
    keywords: ['blueberries', 'blueberry'],
    caloriesPerUnit: 85,
    unitLabel: 'per cup',
  },
  {
    name: 'Chocolate chip cookie',
    keywords: ['cookie'],
    caloriesPerUnit: 80,
    unitLabel: 'per medium cookie',
  },
  {
    name: 'Pizza slice (cheese)',
    keywords: ['pizza'],
    caloriesPerUnit: 285,
    unitLabel: 'per slice (14")',
  },
  {
    name: 'Hamburger (single patty)',
    keywords: ['burger', 'hamburger'],
    caloriesPerUnit: 300,
    unitLabel: 'per burger',
  },
  {
    name: 'French fries (fast-food)',
    keywords: ['fries', 'french fries'],
    caloriesPerUnit: 365,
    unitLabel: 'per medium serving',
  },
  {
    name: 'Soda',
    keywords: ['soda', 'cola'],
    caloriesPerUnit: 140,
    unitLabel: 'per 12 oz can',
  },
  {
    name: 'Protein shake',
    keywords: ['protein shake', 'whey'],
    caloriesPerUnit: 120,
    unitLabel: 'per scoop with water',
  },
];

// Utility helpers

// Format YYYY-MM-DD dates into a localized string, avoiding timezone shifts that can
// happen when parsing with the browser's Date constructor directly.
function formatDateLabel(dateString: string) {
  const [year, month, day] = dateString.split('-').map((part) => Number(part));
  if (!year || !month || !day) return dateString;
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString();
}

function App() {
  // Component States
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('weight');

  const today = new Date().toISOString().slice(0, 10);

  const [formDate, setFormDate] = useState(today);
  const [formKind, setFormKind] = useState<EntryKind>('weight');
  const [formWeight, setFormWeight] = useState('');
  const [formCalories, setFormCalories] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formMealType, setFormMealType] = useState<MealType>('breakfast');

  const [caloriesDate, setCaloriesDate] = useState(today);
  const [editId, setEditId] = useState<number | null>(null);
  const [editWeight, setEditWeight] = useState('');
  const [editDate, setEditDate] = useState(today);
  const [editMealCalories, setEditMealCalories] = useState('');
  const [editMealType, setEditMealType] = useState<MealType>('breakfast');
  const [editNote, setEditNote] = useState('');

  const [foodQuery, setFoodQuery] = useState('');
  const [portionCount, setPortionCount] = useState('1');

  // Load existing entries from the backend on component mount.
  // Keeps the UI in sync with the server state
  useEffect(() => {
    const fetchEntries = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE_URL}/api/entries`);
        if (!res.ok) {
          throw new Error('Failed to load entries');
        }
        const data = (await res.json()) as Entry[];
        setEntries(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchEntries();
  }, []);

  const weightEntries = useMemo(
    () =>
      entries
        .filter((e) => e.kind === 'weight')
        .sort((a, b) => (a.date < b.date ? -1 : 1)),
    [entries]
  );

  const caloriesForSelectedDate = useMemo(
    () =>
      entries.filter((e) => e.kind === 'meal' && e.date === caloriesDate),
    [entries, caloriesDate]
  );

  const estimated = useMemo(() => {
    if (!foodQuery.trim()) return null;
    const lower = foodQuery.toLowerCase();
    const match = FOOD_LOOKUP.find((item) =>
      item.keywords.some((kw) => lower.includes(kw))
    );
    if (!match) return null;
    const count = Number(portionCount) || 1;
    const total = Math.round(match.caloriesPerUnit * count);
    return {
      match,
      total,
    };
  }, [foodQuery, portionCount]);

  // Submit a new entry (weight or meal) to the backend
  const handleSubmit = async (e: React.FormEvent, kindOverride?: EntryKind) => {
    e.preventDefault();
    setError(null);

    try {
      const kind = kindOverride ?? formKind;
      const body: any = {
        date: formDate,
        kind,
      };

      if (kind === 'weight') {
        const parsedWeight = Number(formWeight);
        if (Number.isNaN(parsedWeight)) {
          setError('Please enter a valid weight.');
          return;
        }
        body.weight = parsedWeight;
      } else {
        const parsedCalories = Number(formCalories);
        if (Number.isNaN(parsedCalories)) {
          setError('Please enter a valid calorie amount.');
          return;
        }
        body.calories = parsedCalories;
        body.mealType = formMealType;
      }

      if (formNote.trim()) {
        body.note = formNote.trim();
      }

      const res = await fetch(`${API_BASE_URL}/api/entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errorPayload = (await res.json()) as { error?: string };
        throw new Error(errorPayload.error || 'Failed to create entry');
      }

      const created = (await res.json()) as Entry;
      setEntries((prev) => [created, ...prev]);

      setFormDate(today);
      setFormWeight('');
      setFormCalories('');
      setFormNote('');
      setFormMealType('breakfast');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  // Delete an entry on the backend and remove it from local state
  const handleDelete = async (id: number) => {
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/entries/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok && res.status !== 404) {
        throw new Error('Failed to delete entry');
      }
      setEntries((prev) => prev.filter((entry) => entry.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  // Prepare the form for editing an existing weight entry.
  const startEditWeight = (entry: Entry) => {
    setEditId(entry.id);
    setEditDate(entry.date);
    setEditWeight(entry.weight != null ? String(entry.weight) : '');
    setEditNote(entry.note || '');
    setEditMealCalories('');
  };

  // Prepare the form for editing an existing meal entry.
  const startEditMeal = (entry: Entry) => {
    setEditId(entry.id);
    setEditDate(entry.date);
    setEditMealCalories(entry.calories != null ? String(entry.calories) : '');
    setEditMealType((entry.mealType || 'breakfast') as MealType);
    setEditNote(entry.note || '');
    setEditWeight('');
  };

  // Persist edits to an existing entry (weight or meal).
  const handleSaveEdit = async () => {
    if (editId == null) return;
    setError(null);

    const existing = entries.find((e) => e.id === editId);
    if (!existing) return;

    try {
      const body: any = {
        date: editDate,
        kind: existing.kind,
      };

      if (existing.kind === 'weight') {
        const parsedWeight = Number(editWeight);
        if (Number.isNaN(parsedWeight)) {
          setError('Please enter a valid weight.');
          return;
        }
        body.weight = parsedWeight;
      } else {
        const parsedCalories = Number(editMealCalories);
        if (Number.isNaN(parsedCalories)) {
          setError('Please enter a valid calorie amount.');
          return;
        }
        body.calories = parsedCalories;
        body.mealType = editMealType;
      }

      if (editNote.trim()) {
        body.note = editNote.trim();
      }

      const res = await fetch(`${API_BASE_URL}/api/entries/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errorPayload = (await res.json()) as { error?: string };
        throw new Error(errorPayload.error || 'Failed to update entry');
      }

      const updated = (await res.json()) as Entry;
      setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setEditId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const weightPoints = weightEntries.map((entry, index) => ({
    x: index,
    label: formatDateLabel(entry.date),
    value: entry.weight ?? 0,
  }));

  const maxWeight = weightPoints.reduce(
    (max, p) => (p.value > max ? p.value : max),
    0
  );
  const minWeight = weightPoints.reduce(
    (min, p) => (p.value < min ? p.value : min),
    maxWeight || 0
  );

  const normalizedPoints =
    maxWeight === minWeight
      ? weightPoints.map((p) => ({ ...p, y: 50 }))
      : weightPoints.map((p) => ({
          ...p,
          y: 10 + ((p.value - minWeight) / (maxWeight - minWeight || 1)) * 80,
        }));

  const pathD =
    normalizedPoints.length === 0
      ? ''
      : normalizedPoints
          .map((p, idx) => {
            const x =
              normalizedPoints.length === 1
                ? 50
                : (idx / (normalizedPoints.length - 1)) * 100;
            const y = 100 - p.y;
            return `${idx === 0 ? 'M' : 'L'} ${x},${y}`;
          })
          .join(' ');

  return (
    <div className="app">
      <header className="app-header">
        <h1>Lightweight Tracker</h1>
        <p className="subtitle">
          Log your weight and daily calories to stay on track.
        </p>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-button ${view === 'weight' ? 'tab-button-active' : ''}`}
            onClick={() => setView('weight')}
          >
            Weight
          </button>
          <button
            type="button"
            className={`tab-button ${view === 'calories' ? 'tab-button-active' : ''}`}
            onClick={() => setView('calories')}
          >
            Calories
          </button>
        </div>
      </header>

      <main className="layout">
        {view === 'weight' ? (
          <>
            <section className="panel">
              <h2>Log weight</h2>
              <form
                className="form"
                onSubmit={(e) => {
                  setFormKind('weight');
                  void handleSubmit(e, 'weight');
                }}
              >
                <div className="field-row">
                  <label>
                    Date
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Weight (kg)
                    <input
                      type="number"
                      step="0.1"
                      value={formWeight}
                      onChange={(e) => setFormWeight(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <label>
                  Optional note
                  <input
                    type="text"
                    placeholder="e.g. morning, post-workout, etc."
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                  />
                </label>

                <input type="hidden" value={formKind} readOnly />

                <button type="submit" className="primary-button">
                  Save weight
                </button>
              </form>
              {error && <p className="error">{error}</p>}
            </section>

            <section className="panel">
              <h2>Trend</h2>
              {loading && <p>Loading entries…</p>}
              {!loading && weightEntries.length === 0 && (
                <p>No weights yet. Log your first entry on the left.</p>
              )}
              {weightEntries.length > 0 && (
                <div className="chart-container">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="lineGradient" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="#4f46e5" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="url(#lineGradient)"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <div className="chart-x-labels">
                    {normalizedPoints.map((p, idx) => {
                      const x =
                        normalizedPoints.length === 1
                          ? 50
                          : (idx / (normalizedPoints.length - 1)) * 100;
                      return (
                        <span
                          key={`${p.label}-${idx}`}
                          className="chart-x-label"
                          style={{ left: `${x}%` }}
                        >
                          {p.label}
                        </span>
                      );
                    })}
                  </div>
                  <div className="chart-legend">
                    <span>
                      Latest:{' '}
                      <strong>
                        {weightEntries[weightEntries.length - 1].weight} kg
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              <h3>Weights</h3>
              <ul className="entries-list">
                {weightEntries
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <li key={entry.id} className="entry-row">
                      <div>
                        <div className="entry-meta">
                          <span>{formatDateLabel(entry.date)}</span>
                          <span className="tag tag-weight">weight</span>
                        </div>
                        {editId === entry.id ? (
                          <div className="entry-edit-row">
                            <input
                              type="date"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                            />
                            <input
                              type="number"
                              step="0.1"
                              value={editWeight}
                              onChange={(e) => setEditWeight(e.target.value)}
                            />
                            <input
                              type="text"
                              placeholder="note"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                            />
                          </div>
                        ) : (
                          <div className="entry-details">
                            {entry.weight != null && <span>{entry.weight} kg</span>}
                            {entry.note && (
                              <span className="entry-note">· {entry.note}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="entry-actions">
                        {editId === entry.id ? (
                          <>
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={handleSaveEdit}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => setEditId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => startEditWeight(entry)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => handleDelete(entry.id)}
                            >
                              ✕
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
              </ul>
            </section>
          </>
        ) : (
          <>
            <section className="panel">
              <h2>Log calories</h2>
              <form
                className="form"
                onSubmit={(e) => {
                  setFormKind('meal');
                  void handleSubmit(e, 'meal');
                }}
              >
                <div className="field-row">
                  <label>
                    Date
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Meal
                    <select
                      value={formMealType}
                      onChange={(e) => setFormMealType(e.target.value as MealType)}
                    >
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="dinner">Dinner</option>
                      <option value="snack">Snack</option>
                    </select>
                  </label>
                </div>

                <label>
                  Description (for your own notes)
                  <input
                    type="text"
                    placeholder="e.g. 2 eggs and toast"
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                  />
                </label>

                <label>
                  Calories
                  <input
                    type="number"
                    step="1"
                    value={formCalories}
                    onChange={(e) => setFormCalories(e.target.value)}
                    required
                  />
                </label>

                <div className="estimate-row">
                  <label>
                    Quick estimate helper
                    <input
                      type="text"
                      placeholder="e.g. egg, banana, chicken breast"
                      value={foodQuery}
                      onChange={(e) => setFoodQuery(e.target.value)}
                    />
                  </label>
                  <label>
                    Portion count
                    <input
                      type="number"
                      min="0"
                      step="0.25"
                      value={portionCount}
                      onChange={(e) => setPortionCount(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      if (estimated != null) {
                        setFormCalories(String(estimated.total));
                      }
                    }}
                  >
                    Use estimate
                  </button>
                </div>
                {estimated != null && (
                  <p className="estimate-note">
                    Match: <strong>{estimated.match.name}</strong> (
                    {estimated.match.unitLabel}) – approx{' '}
                    <strong>{estimated.total}</strong> cal for this portion
                  </p>
                )}

                <input
                  type="hidden"
                  value="meal"
                  readOnly
                />

                <button type="submit" className="primary-button">
                  Save meal
                </button>
              </form>
              {error && <p className="error">{error}</p>}
            </section>

            <section className="panel">
              <h2>Day view</h2>
              <div className="field-row">
                <label>
                  Day
                  <input
                    type="date"
                    value={caloriesDate}
                    onChange={(e) => setCaloriesDate(e.target.value)}
                  />
                </label>
              </div>

              <p className="subtitle">
                Total calories:{' '}
                <strong>
                  {caloriesForSelectedDate.reduce(
                    (sum, entry) => sum + (entry.calories || 0),
                    0
                  )}
                </strong>
              </p>

              <ul className="entries-list">
                {['breakfast', 'lunch', 'dinner', 'snack'].map((meal) => {
                  const items = caloriesForSelectedDate.filter(
                    (entry) => entry.mealType === meal
                  );
                  if (items.length === 0) return null;
                  return (
                    <li key={meal} className="meal-group">
                      <div className="meal-header">
                        <span className="tag tag-meal">{meal}</span>
                      </div>
                      <ul className="meal-items">
                        {items.map((entry) => (
                          <li key={entry.id} className="entry-row">
                            <div>
                              <div className="entry-meta">
                                <span>{formatDateLabel(entry.date)}</span>
                              </div>
                              {editId === entry.id ? (
                                <div className="entry-edit-row">
                                  <input
                                    type="date"
                                    value={editDate}
                                    onChange={(e) => setEditDate(e.target.value)}
                                  />
                                  <select
                                    value={editMealType}
                                    onChange={(e) =>
                                      setEditMealType(e.target.value as MealType)
                                    }
                                  >
                                    <option value="breakfast">Breakfast</option>
                                    <option value="lunch">Lunch</option>
                                    <option value="dinner">Dinner</option>
                                    <option value="snack">Snack</option>
                                  </select>
                                  <input
                                    type="number"
                                    step="1"
                                    value={editMealCalories}
                                    onChange={(e) => setEditMealCalories(e.target.value)}
                                  />
                                  <input
                                    type="text"
                                    placeholder="note"
                                    value={editNote}
                                    onChange={(e) => setEditNote(e.target.value)}
                                  />
                                </div>
                              ) : (
                                <div className="entry-details">
                                  {entry.calories != null && (
                                    <span>{entry.calories} cal</span>
                                  )}
                                  {entry.note && (
                                    <span className="entry-note">· {entry.note}</span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="entry-actions">
                              {editId === entry.id ? (
                                <>
                                  <button
                                    type="button"
                                    className="ghost-button"
                                    onClick={handleSaveEdit}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="ghost-button"
                                    onClick={() => setEditId(null)}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="ghost-button"
                                    onClick={() => startEditMeal(entry)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="ghost-button"
                                    onClick={() => handleDelete(entry.id)}
                                  >
                                    ✕
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
