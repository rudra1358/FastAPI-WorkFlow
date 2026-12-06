import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
// @ts-expect-error plain JS helper shared with scripts/gen-index.mjs
import { writeIndex } from './scripts/index-writer.mjs'
// @ts-expect-error plain JS helper shared with scripts/gen-index.mjs
import { writeIcons } from './scripts/icons-writer.mjs'

/**
 * Keeps src/data/generated/*.json in sync while `npm run dev` is running:
 * when a topic, project or module file changes, the index is rebuilt.
 * (Before dev/build, scripts/gen-index.mjs generates it once.)
 */
function contentIndex(): Plugin {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    name: 'fwn-content-index',
    apply: 'serve',
    configureServer(server) {
      const regen = async () => {
        try {
          // Invalidate cached content modules so the SSR load sees the edit.
          server.environments.ssr.moduleGraph.invalidateAll()
          const { buildIndex } = await server.ssrLoadModule('/src/data/buildIndex.ts')
          const r = writeIndex(buildIndex())
          await writeIcons()
          if (r.changed) server.config.logger.info(`content index updated (${r.topics} topics, ${r.projects} projects)`, { timestamp: true })
        } catch (e) {
          server.config.logger.error(`content index: ${(e as Error).message}`)
        }
      }
      const onChange = (file: string) => {
        if (!/[\\/]src[\\/]data[\\/](topics|projects|modules|visuals)[\\/]/.test(file)) return
        clearTimeout(timer)
        timer = setTimeout(regen, 300)
      }
      server.watcher.on('change', onChange)
      server.watcher.on('add', onChange)
      server.watcher.on('unlink', onChange)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // "static" mode (npm run build:static): relative asset paths, so the build works from any folder.
  base: mode === 'static' ? './' : '/',
  plugins: [react(), tailwindcss(), contentIndex()],
  build: {
    // The full-text search index (~300 KB gzip) and the playground editor are large on purpose;
    // both are lazy chunks, loaded only when search or the playground is used.
    chunkSizeWarningLimit: 1000,
  },
  server: {
    // project pages import real, tested source files from ../examples with ?raw
    fs: { allow: ['..'] },
  },
}))
