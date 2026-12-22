import { spawn } from 'node:child_process';
import path from 'node:path';
import express from 'express';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { ROOT } from '../pipeline/config';
import { createApi } from './api';

const PORT = 4100;
const url = `http://localhost:${PORT}`;
const built = path.join(ROOT, 'node_modules', '.panel');

// Building takes under a second, so the page always matches the code, and only the finished files are served.
await build({
  root: path.join(ROOT, 'admin', 'ui'),
  configFile: false,
  envDir: false,
  plugins: [react()],
  logLevel: 'warn',
  build: { outDir: built, emptyOutDir: true },
});

const app = express();
// The first rule of the API also protects the page's own files.
app.use(createApi({ port: PORT }));
app.use(express.static(built));

const open = () => {
  if (process.env.PANEL_NO_BROWSER) return;
  const [command, args] =
    process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  spawn(command as string, args as string[], { stdio: 'ignore' }).on('error', () => {});
};

const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`\nDota Mythos panel: ${url}\nKeep this window open while you use it. Press Ctrl+C to close the panel.\n`);
  open();
});
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`The panel is already open: ${url}`);
  open();
  setTimeout(() => process.exit(0), 1000);
});
