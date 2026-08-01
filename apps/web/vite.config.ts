import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    define: {
      __APP_ENV__: JSON.stringify(env),
    },
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/@mui/icons-material/')) return 'mui-icons';
            if (id.includes('/@mui/material/')) return 'mui-material';
            if (id.includes('/@mui/system/') || id.includes('/@mui/base/')) return 'mui-system';
            if (id.includes('/@emotion/')) return 'emotion';
            if (id.includes('/@tanstack/')) return 'query';
            if (id.includes('/react-router')) return 'router';
            if (id.includes('/react-dom/') || id.includes('/react/')) return 'react';
            return undefined;
          },
        },
      },
    },
    server: {
      port: Number(process.env.WEB_PORT ?? 5173),
    },
  };
});
