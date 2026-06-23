import cloudflare from '@astrojs/cloudflare';
import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'server',
  devToolbar: {
    enabled: false
  },
  session: {
    driver: {
      entrypoint: new URL('./src/lib/astro-session-driver.ts', import.meta.url)
    },
    cookie: {
      name: 'creaspark-session',
      sameSite: 'lax',
      secure: true
    }
  },
  adapter: cloudflare({
    imageService: 'compile',
    prerenderEnvironment: 'node'
  }),
  integrations: [solid()],
  vite: {
    plugins: [tailwindcss()]
  }
});
