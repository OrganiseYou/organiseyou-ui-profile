interface ImportMetaEnv {
  /** A local organisation's API address, instead of the fake server. */
  readonly VITE_OY_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
