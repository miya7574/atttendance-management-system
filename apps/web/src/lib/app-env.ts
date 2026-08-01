declare const __APP_ENV__: Record<string, string>;

export const appEnv: Readonly<Record<string, string>> =
  typeof __APP_ENV__ === 'undefined' ? {} : __APP_ENV__;
