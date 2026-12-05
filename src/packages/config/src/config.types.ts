export type LoadAppEnvOptions = {
  /** App package root (directory that contains `.env`). */
  rootDir: string;
  /** Defaults to `.env` under `rootDir`. */
  envFile?: string;
};
