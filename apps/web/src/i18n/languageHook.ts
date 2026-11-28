// Keep the context and hook separate from the provider component so Fast Refresh can preserve component state.
import { createContext, useContext } from "react";
import type { LanguageApi } from "./LanguageContext";

export const LanguageContext = createContext<LanguageApi | null>(null);

/** Accede al idioma y al traductor del proveedor activo. */
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
