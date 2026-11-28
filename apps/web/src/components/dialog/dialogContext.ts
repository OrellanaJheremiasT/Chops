// The promise-based dialog API lets callers wait for confirmation before starting a write.

import { createContext, useContext } from "react";

/** Distingue la intención visual del diálogo. */
export type DialogTone = "danger" | "warning" | "info";

/** Define los textos y acciones visibles del diálogo. */
export type DialogOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  closeLabel?: string;
  tone?: DialogTone;
};

/** Expone alertas y confirmaciones que pueden esperarse de forma asíncrona. */
export type DialogAPI = {
  confirm: (options: DialogOptions) => Promise<boolean>;
  alert: (options: DialogOptions) => Promise<void>;
};

/** Comunica las solicitudes de confirmación y aviso al proveedor activo. */
export const DialogContext = createContext<DialogAPI | null>(null);

/** Recupera los controles del proveedor de diálogos. */
export function useAppDialog(): DialogAPI {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error("useAppDialog requires DialogProvider");
  }

  return context;
}
