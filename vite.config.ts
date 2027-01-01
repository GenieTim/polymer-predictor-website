import adapter from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'
import { generateIconsPlugin } from './scripts/generate-icons.ts'

// Adjust the base path for GitHub Pages deployments. When served from
// https://<user>.github.io/<repo>/ assets need the repo sub-path.
// If you later use a custom domain (CNAME) you can set base back to ''.
const base =
  process.env.GITHUB_ACTIONS === 'true' ? '/polymer-predictor-website' : ''

export default defineConfig({
  plugins: [
    sveltekit({
      // GitHub Pages shows 404.html for all paths without a file
      adapter: adapter({ pages: 'dist', fallback: '404.html' }),
      paths: { base },
    }),
    generateIconsPlugin({ base: `${base}/` }),
  ],
  server: {
    headers: {
      // Required headers for SharedArrayBuffer and WASM
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
  },
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
  worker: {
    format: 'es',
  },
})
