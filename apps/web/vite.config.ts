import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser only ever talks to this origin, as the contract asks. Vite passes /api and uploaded
// pictures on to Nest.
// The target stays fixed because main.ts only listens on 127.0.0.1.
const target = 'http://127.0.0.1:3000';
const proxy = { '/api': { target }, '/images/uploads': { target } };
const server = { host: 'localhost', port: 5173, strictPort: true, proxy };

export default defineConfig({ plugins: [react()], server, preview: server });
