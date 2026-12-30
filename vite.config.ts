import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const PROD_HIGH_SCORES_ORIGIN = 'https://color-connect-game.netlify.app';

/**
 * Dev-only GET proxy for /api/high-scores so local Vite previews can read the
 * live leaderboard without cross-origin 403/CORS errors (production checks
 * same-origin and sets no CORS headers). POST (start/submit) is intentionally
 * blocked so local dev never writes to production.
 */
function devHighScoresReadProxy(): Plugin {
  return {
    name: 'dev-high-scores-read-proxy',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/high-scores', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ message: 'Score writes are disabled in local dev.' }));
          return;
        }
        try {
          const queryIndex = req.url?.indexOf('?') ?? -1;
          const query = queryIndex >= 0 ? req.url!.slice(queryIndex) : '';
          const upstream = await fetch(`${PROD_HIGH_SCORES_ORIGIN}/api/high-scores${query}`, {
            method: 'GET',
            headers: { Accept: 'application/json' },
          });
          const body = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(body);
        } catch (error) {
          console.error('Dev high-scores read proxy error:', error);
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ message: 'Failed to reach production leaderboard.' }));
        }
      });
    },
  };
}

export default defineConfig(() => {
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        allowedHosts: true as const,
      },
      plugins: [react(), devHighScoresReadProxy()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
