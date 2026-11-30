/// <reference types="vite/client" />
import { fileURLToPath } from 'node:url'
import base from './vite.config'

/** The cluster page alone, into the existing `dist`: the companion's is the 3.0.1 tree's prebuilt one, not this
 *  repo's (a full build would put the older companion back; owner 2026-11-29, 「又变成旧版 ui 了」). */
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const config = base as unknown as { build: Record<string, unknown>; [key: string]: unknown }

export default {
  ...config,
  build: {
    ...config.build,
    emptyOutDir: false,
    rollupOptions: {
      ...(config.build.rollupOptions as Record<string, unknown>),
      input: { cluster: at('./cluster.html') },
    },
  },
}
