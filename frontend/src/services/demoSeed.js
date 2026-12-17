// Seed data for demo mode. Due dates are offsets in days from "today" so the
// board always shows a realistic spread (overdue, due today, upcoming)
// whenever it is seeded.

// Local-calendar YYYY-MM-DD for today + `days` (negative = in the past).
export function dayOffsetIso(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const SEED_TAGS = [
  { id: 1, name: 'Coursework', colour: '#a5c8f0' },
  { id: 2, name: 'Lab', colour: '#b9e4c9' },
  { id: 3, name: 'Project', colour: '#f6d8a8' },
  { id: 4, name: 'Admin', colour: '#e3c8f2' },
];

// due: day offset from today, or null for no due date. tags: tag ids.
const SEED_TASKS = [
  { title: 'Finish fluid mechanics problem sheet 3', description: 'Questions 4–7 left: pipe flow and Bernoulli.', status: 'todo', priority: 'high', due: 0, tags: [1] },
  { title: 'Email project supervisor about scope', description: 'Ask whether the sensor rig is in scope for term 1.', status: 'todo', priority: 'medium', due: -1, tags: [4] },
  { title: 'Revise Fourier series before the tutorial', description: '', status: 'todo', priority: 'medium', due: 3, tags: [1] },
  { title: 'Read thermodynamics notes: Rankine cycle', description: 'Chapter 4, plus the worked examples.', status: 'todo', priority: 'low', due: 6, tags: [1] },
  { title: 'Book a 3D-printer slot in the workshop', description: '', status: 'todo', priority: 'low', due: null, tags: [2, 3] },
  { title: 'Write up beam-deflection lab report', description: 'Results done; still need error analysis and discussion.', status: 'in_progress', priority: 'high', due: -2, tags: [2] },
  { title: 'Tune PID controller in Simulink', description: 'Overshoot is ~30%. Try lowering Kp and adding derivative filter.', status: 'in_progress', priority: 'high', due: 0, tags: [3] },
  { title: 'Prepare slides for group design review', description: 'My section: drivetrain concept and mass budget.', status: 'in_progress', priority: 'medium', due: 2, tags: [3] },
  { title: 'Submit structures coursework', description: '', status: 'done', priority: 'high', due: -3, tags: [1] },
  { title: 'Push bracket CAD model to GitHub', description: '', status: 'done', priority: 'medium', due: null, tags: [3] },
  { title: 'Set up Python venv for lab data analysis', description: 'numpy, pandas, matplotlib.', status: 'done', priority: 'low', due: null, tags: [2] },
];

// Builds a fresh demo state: { tasks, tags, nextTaskId, nextTagId, seededOn }.
export function buildSeedState() {
  const tagsById = new Map(SEED_TAGS.map(tag => [tag.id, tag]));
  const positions = { todo: 0, in_progress: 0, done: 0 };
  const now = new Date().toISOString();

  const tasks = SEED_TASKS.map((seed, index) => ({
    id: index + 1,
    user_id: 0,
    title: seed.title,
    description: seed.description,
    status: seed.status,
    position: positions[seed.status]++,
    priority: seed.priority,
    due_date: seed.due === null ? null : dayOffsetIso(seed.due),
    completed_at: seed.status === 'done' ? now : null,
    tags: seed.tags.map(id => ({ ...tagsById.get(id) })),
  }));

  return {
    tasks,
    tags: SEED_TAGS.map(tag => ({ ...tag })),
    nextTaskId: tasks.length + 1,
    nextTagId: SEED_TAGS.length + 1,
    seededOn: dayOffsetIso(0),
  };
}
