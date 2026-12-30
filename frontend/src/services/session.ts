export const SESSION_CHANGED = 'session-changed';

export function saveSession(
  token: string,
  user: unknown,
  options?: { demo?: boolean }
) {
  sessionStorage.setItem('token', token);
  sessionStorage.setItem('user', JSON.stringify(user));
  if (options?.demo) {
    sessionStorage.setItem('demo_mode', 'true');
  } else {
    sessionStorage.removeItem('demo_mode');
  }
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function clearSession() {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('demo_mode');
  window.dispatchEvent(new Event(SESSION_CHANGED));
}
