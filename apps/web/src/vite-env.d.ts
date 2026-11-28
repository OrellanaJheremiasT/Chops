
/// <reference types="vite/client" />
// Declare client-visible build variables here so Vite configuration stays typed across consumers.

/** Declara las variables de entorno que la aplicación lee de Vite. */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

/** Expone la configuración tipada de Vite al módulo. */
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
