import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/generated');

function writeIfChanged(file, data) {
  const path = resolve(DIR, file);
  const json = JSON.stringify(data);
  let old = '';
  try {
    old = readFileSync(path, 'utf8');
  } catch {
    /* first run */
  }
  if (old !== json) {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(path, json);
  }
  return { bytes: json.length, changed: old !== json };
}

/** Writes content-index.json and search-index.json, only when they changed (avoids reload loops in dev). */
export function writeIndex({ index, search }) {
  const a = writeIfChanged('content-index.json', index);
  const b = writeIfChanged('search-index.json', search);
  return { bytes: a.bytes, searchBytes: b.bytes, topics: index.topics.length, projects: index.projects.length, changed: a.changed || b.changed };
}
