import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    define: {
      __APP_ENV__: JSON.stringify(env),
    },
    plugins: [react()],
    server: {
      port: Number(process.env.WEB_PORT ?? 5173),
    },
  };
});
