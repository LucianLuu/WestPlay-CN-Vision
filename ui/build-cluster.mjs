import { fileURLToPath } from 'node:url'
import { build } from 'vite'

/** The cluster page alone: the companion's own dist is prebuilt (the 3.0.1 tree's, not this repo's), so a full
 *  `vite build` would overwrite it with the older companion (owner 2026-11-29). Its chunks stay as they are. */
const at = (path) => fileURLToPath(new URL(path, import.meta.url))

await build({
  configFile: at('./vite.config.ts'),
  build: {
    emptyOutDir: false,
    rollupOptions: { input: { cluster: at('./cluster.html') } },
  },
})
