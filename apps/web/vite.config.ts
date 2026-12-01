import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
};

function serveVillageExplorerStatic(): Plugin {
  const explorerRoot = path.resolve(__dirname, 'public/village-explorer');

  const attachMiddleware = (middlewares: {
    use: (
      handler: (
        req: { url?: string },
        res: {
          statusCode: number;
          setHeader: (name: string, value: string) => void;
          end: (body?: Buffer | string) => void;
        },
        next: () => void
      ) => void
    ) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const rawUrl = (req.url || '').split('?')[0];
      if (!rawUrl.startsWith('/village-explorer')) {
        next();
        return;
      }

      const relPath = rawUrl.replace(/^\/village-explorer\/?/, '') || 'index.html';
      const resolvedPath = path.resolve(explorerRoot, relPath);
      if (
        !resolvedPath.startsWith(explorerRoot + path.sep) &&
        resolvedPath !== path.join(explorerRoot, 'index.html')
      ) {
        next();
        return;
      }

      const filePath =
        fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isDirectory()
          ? path.join(resolvedPath, 'index.html')
          : resolvedPath;

      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        next();
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(fs.readFileSync(filePath));
    });
  };

  return {
    name: 'serve-village-explorer-static',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), serveVillageExplorerStatic()],
  server: {
    port: 5173,
    host: '0.0.0.0',
    proxy: {
      '/api/ai': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    host: '0.0.0.0',
    proxy: {
      '/api/ai': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
