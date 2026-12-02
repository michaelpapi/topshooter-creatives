import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://topshooter.netlify.app',
  build: { format: 'directory', assets: 'assets' },
});
