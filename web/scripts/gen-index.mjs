// Generates src/data/generated/content-index.json from the content files.
// Runs automatically before `npm run dev` and `npm run build`; the dev server also
// regenerates it whenever a topic/project/module file changes (see vite.config.ts).
import { createServer } from 'vite';
import { writeIndex } from './index-writer.mjs';
import { writeIcons } from './icons-writer.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', configFile: false });
try {
  const { buildIndex } = await server.ssrLoadModule('/src/data/buildIndex.ts');
  const { bytes, searchBytes, topics, projects } = writeIndex(buildIndex());
  console.log(`content index: ${topics} topics, ${projects} projects, ${(bytes / 1024).toFixed(0)} KB (+ ${(searchBytes / 1024).toFixed(0)} KB search index, loaded on demand)`);
  const icons = await writeIcons();
  console.log(`icons: ${icons.count} used${icons.unknown.length ? `, UNKNOWN (rendered as Circle): ${icons.unknown.join(', ')}` : ''}`);
} finally {
  await server.close();
}
