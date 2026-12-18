export type CountDraft = { value: string; expected: number };

/** El valor de referencia se toma al iniciar el conteo y se libera al borrar el campo. */
export function editCount(draft: CountDraft | null, value: string, current: number): CountDraft | null {
  if (!value) return null;
  return { value, expected: draft?.expected ?? current };
}
