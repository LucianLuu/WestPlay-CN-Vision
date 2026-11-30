/// <reference types="vite/client" />
import { fileURLToPath } from 'node:url'
import base from './vite.config'

/** The cabin page alone, into the existing `dist`: the companion's (index.html) is the 3.0.1 tree's prebuilt one,
 *  not this repo's, so only the page whose `ClusterFeed` was changed is rebuilt here. */
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const config = base as unknown as { build: Record<string, unknown>; [key: string]: unknown }

export default {
  ...config,
  build: {
    ...config.build,
    emptyOutDir: false,
    rollupOptions: {
      ...(config.build.rollupOptions as Record<string, unknown>),
      input: { cabin: at('./cabin.html') },
    },
  },
}
