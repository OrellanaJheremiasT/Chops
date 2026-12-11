import { useRef, useState, type FormEvent } from "react";

/** Mientras el navegador confirma la operación, un segundo envío no debe duplicarla. */
export function useSubmission(handler: () => Promise<void>) {
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    try {
      await handler();
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  return { pending, submit };
}
