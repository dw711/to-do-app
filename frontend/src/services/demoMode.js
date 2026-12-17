// Demo-mode flag. Kept in its own module so both the auth layer and the
// low-level fetch wrapper (api.js) can check it without importing React.

// localStorage key holding '1' while demo mode is on. Changing it orphans
// any existing demo session (visitors just land on the login page again).
const DEMO_FLAG_KEY = 'taskboard_demo';

// Query parameter that switches demo mode on, e.g. todo.duowang.dev/?demo=1
const DEMO_QUERY_PARAM = 'demo';

// In-memory copy, so the flag still works when storage is blocked
// (private browsing, disabled cookies) for the lifetime of the tab.
let demoActive = readStoredFlag();

function readStoredFlag() {
  try {
    return localStorage.getItem(DEMO_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function isDemoActive() {
  return demoActive;
}

export function enableDemo() {
  demoActive = true;
  try { localStorage.setItem(DEMO_FLAG_KEY, '1'); } catch { /* storage unavailable: memory only */ }
}

export function disableDemo() {
  demoActive = false;
  try { localStorage.removeItem(DEMO_FLAG_KEY); } catch { /* ignore */ }
}

// True when the current URL asks for demo mode (?demo=1).
export function urlRequestsDemo() {
  try {
    return new URLSearchParams(window.location.search).get(DEMO_QUERY_PARAM) === '1';
  } catch {
    return false;
  }
}
