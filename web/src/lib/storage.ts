/**
 * Safe wrappers around localStorage / sessionStorage.
 *
 * Some environments (sandboxed iframes, private modes, strict privacy settings) make these
 * APIs throw. The site must keep working there, so every access is guarded and falls back to
 * an in-memory map for the current visit.
 */
function make(kind: 'localStorage' | 'sessionStorage') {
  const memory = new Map<string, string>();
  let store: Storage | null = null;
  try {
    const s = window[kind];
    const probe = '__fwn_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    store = s;
  } catch {
    store = null;
  }
  return {
    /** False when the browser refuses storage (data then lasts only for this visit). */
    persistent: store !== null,
    get(key: string): string | null {
      try {
        return store ? store.getItem(key) : (memory.get(key) ?? null);
      } catch {
        return memory.get(key) ?? null;
      }
    },
    set(key: string, value: string) {
      memory.set(key, value);
      try {
        store?.setItem(key, value);
      } catch {
        /* quota or sandbox: the in-memory copy still works for this visit */
      }
    },
    remove(key: string) {
      memory.delete(key);
      try {
        store?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const local = make('localStorage');
export const session = make('sessionStorage');
