// Demo data service: the same interface as apiTasksService, but backed by an
// in-browser store. Nothing here calls fetch, so demo actions can never reach
// the backend. The rules (filters, ordering, repositioning, validation) copy
// backend/app/routes/tasks.py and tags.py so the UI behaves identically.
import { buildSeedState, dayOffsetIso } from './demoSeed';

// localStorage key for the demo board. Changing it starts every visitor
// on a fresh seed (old state under the previous key is just ignored).
const STATE_KEY = 'taskboard_demo_state';

// Column order, matching the backend enum (used for list ordering).
const STATUS_ORDER = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const COLOUR_RE = /^#[0-9a-f]{6}$/;

let state = null; // lazily loaded on first use

// Loads saved state, or seeds a new board. A board seeded on an earlier day
// is reseeded so "overdue" and "due today" stay meaningful for return visits.
function getState() {
  if (state) return state;
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY));
    if (saved && Array.isArray(saved.tasks) && saved.seededOn === dayOffsetIso(0)) {
      state = saved;
      return state;
    }
  } catch { /* corrupt or unavailable storage: fall through to a fresh seed */ }
  state = buildSeedState();
  save();
  return state;
}

function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch { /* storage full or blocked: the in-memory copy still works */ }
}

// Deep copy so React state never shares objects with the store.
const clone = value => structuredClone(value);

// Resolve asynchronously, like a network call, so components behave the same.
const ok = value => Promise.resolve(clone(value));
const fail = message => Promise.reject(new Error(message));

function findTask(id) {
  return getState().tasks.find(task => task.id === Number(id));
}

function columnTasks(status, exclude) {
  return getState().tasks
    .filter(task => task.status === status && task !== exclude)
    .sort((a, b) => a.position - b.position || a.id - b.id);
}

// Moves a task to `newStatus` at `position` (null = end) and renumbers the
// affected columns, mirroring reposition_task() in the backend.
function reposition(task, newStatus, position) {
  const source = columnTasks(task.status, task);
  const destination = newStatus === task.status ? source : columnTasks(newStatus, task);

  if (newStatus !== task.status) {
    task.status = newStatus;
    task.completed_at = newStatus === 'done' ? new Date().toISOString() : null;
  }
  const insertAt = position === null ? destination.length : Math.min(position, destination.length);
  destination.splice(insertAt, 0, task);
  destination.forEach((item, index) => { item.position = index; });
  if (destination !== source) source.forEach((item, index) => { item.position = index; });
}

// Returns an error message, or null if the fields are valid.
function validateTaskFields(data, { requireTitle }) {
  if (requireTitle || 'title' in data) {
    if (typeof data.title !== 'string' || !data.title.trim()) return 'Title required';
  }
  if ('status' in data && !STATUS_ORDER.includes(data.status)) return 'Invalid status';
  if ('priority' in data && !PRIORITIES.includes(data.priority)) return 'Invalid priority';
  if (data.due_date != null && !/^\d{4}-\d{2}-\d{2}$/.test(data.due_date)) {
    return 'due_date must use YYYY-MM-DD';
  }
  return null;
}

export const demoTasksService = {
  listTasks(filters = {}) {
    const q = (filters.q || '').trim().toLowerCase();
    const tagId = filters.tagId ? Number(filters.tagId) : null;
    const result = getState().tasks.filter(task => {
      if (q && !task.title.toLowerCase().includes(q) &&
          !(task.description || '').toLowerCase().includes(q)) return false;
      if (tagId && !task.tags.some(tag => tag.id === tagId)) return false;
      // ISO dates compare correctly as strings. Range filters exclude undated tasks.
      if (filters.dueFrom && (!task.due_date || task.due_date < filters.dueFrom)) return false;
      if (filters.dueBefore && (!task.due_date || task.due_date > filters.dueBefore)) return false;
      return true;
    });
    result.sort((a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
      a.position - b.position || a.id - b.id);
    return ok(result);
  },

  createTask(data) {
    const error = validateTaskFields(data, { requireTitle: true });
    if (error) return fail(error);
    const s = getState();
    const status = data.status || 'todo';
    const task = {
      id: s.nextTaskId++,
      user_id: 0,
      title: data.title.trim(),
      description: data.description ?? '',
      status,
      position: columnTasks(status).length,
      priority: data.priority || 'medium',
      due_date: data.due_date ?? null,
      completed_at: status === 'done' ? new Date().toISOString() : null,
      tags: [],
    };
    s.tasks.push(task);
    save();
    return ok(task);
  },

  updateTask(id, data) {
    const task = findTask(id);
    if (!task) return fail('Task not found');
    const error = validateTaskFields(data, { requireTitle: false });
    if (error) return fail(error);
    if ('title' in data) task.title = data.title.trim();
    if ('description' in data) task.description = data.description;
    if ('priority' in data) task.priority = data.priority;
    if ('due_date' in data) task.due_date = data.due_date;
    if ('status' in data && data.status !== task.status) reposition(task, data.status, null);
    save();
    return ok(task);
  },

  moveTask(id, status, position) {
    const task = findTask(id);
    if (!task) return fail('Task not found');
    if (!STATUS_ORDER.includes(status)) return fail('Invalid status');
    if (!Number.isInteger(position) || position < 0) return fail('Position must be a non-negative integer');
    reposition(task, status, position);
    save();
    return ok(task);
  },

  setTaskTags(id, tagIds) {
    const task = findTask(id);
    if (!task) return fail('Task not found');
    if (new Set(tagIds).size !== tagIds.length) return fail('tag_ids must not contain duplicates');
    const tags = tagIds.map(tagId => getState().tags.find(tag => tag.id === tagId));
    if (tags.some(tag => !tag)) return fail('One or more tags were not found');
    task.tags = clone(tags);
    save();
    return ok(task);
  },

  deleteTask(id) {
    const s = getState();
    if (!findTask(id)) return fail('Task not found');
    s.tasks = s.tasks.filter(task => task.id !== Number(id));
    save();
    return ok({});
  },

  listTags() {
    const tags = [...getState().tags].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
    return ok(tags);
  },

  createTag(data) {
    const s = getState();
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const colour = typeof data.colour === 'string' ? data.colour.toLowerCase() : '';
    if (!name) return fail('Tag name required');
    if (name.length > 50) return fail('Tag name must be 50 characters or fewer');
    if (!COLOUR_RE.test(colour)) return fail('colour must be a hex value like #6c8ebf');
    if (s.tags.some(tag => tag.name === name)) return fail('A tag with that name already exists');
    const tag = { id: s.nextTagId++, name, colour };
    s.tags.push(tag);
    save();
    return ok(tag);
  },

  deleteTag(id) {
    const s = getState();
    const tagId = Number(id);
    if (!s.tags.some(tag => tag.id === tagId)) return fail('Tag not found');
    s.tags = s.tags.filter(tag => tag.id !== tagId);
    for (const task of s.tasks) task.tags = task.tags.filter(tag => tag.id !== tagId);
    save();
    return ok({});
  },

  // Demo only: throw away all changes and start from the seed again.
  reset() {
    state = buildSeedState();
    save();
    return ok({});
  },
};
