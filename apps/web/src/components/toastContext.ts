// Expose notifications to features without coupling callers to toast rendering or dismissal.
import { createContext, useContext } from "react";

/** Clasifica la notificación por su intención visual. */
export type ToastKind = "success" | "info" | "warning" | "error";
/** Define las acciones para mostrar notificaciones. */
export type ToastAPI = {
  notify: (message: string, kind?: ToastKind) => void;
};

export const ToastContext = createContext<ToastAPI | null>(null);

/** Accede a las notificaciones del proveedor activo. */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("Missing ToastProvider");
  return context;
}
