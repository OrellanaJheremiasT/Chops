// Browser preferences are optional because storage can be blocked by privacy settings or unavailable.
/** localStorage can throw (blocked storage, privacy modes). Never let it break the app. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Intenta guardar el valor en el almacenamiento del navegador. */
export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* preference is simply not persisted */
  }
}
