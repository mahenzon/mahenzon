import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { catalogueSchema, image, imageDirectory, readSelection, translation } from './projects.ts';

const manifest = 'src/generated/catalogue.json';
const metadata = z.object({ image, draft: z.boolean().default(false) });

export function readCatalogue(path = manifest) {
  return existsSync(path) ? catalogueSchema.parse(JSON.parse(readFileSync(path, 'utf8'))) : {};
}

function writeChanged(file: string, data: Buffer) {
  if (existsSync(file) && readFileSync(file).equals(data)) return;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

// Only import the selected projects. An absent sibling checkout is normal on CI.
export function syncCatalogue(source: string, {
  root = process.env.CATALOGUE_DIR ?? '../suren-catalogue',
  snapshot = manifest,
  images = imageDirectory,
} = {}) {
  const selected = readSelection(source);
  const projects = readCatalogue(snapshot);
  if (!existsSync(root)) {
    if (process.env.CATALOGUE_DIR) throw new Error(`Catalogue directory does not exist: ${root}`);
    return projects;
  }

  const covers = new Map<string, Buffer>();
  for (const { slug } of selected) {
    const directory = join(root, 'src/content/projects', slug);
    const file = join(directory, 'project.yaml');
    if (!existsSync(file)) throw new Error(`Unknown catalogue project "${slug}". Expected ${file}`);
    const project = metadata.parse(parse(readFileSync(file, 'utf8')));
    if (project.draft) throw new Error(`Cannot feature draft project "${slug}"`);

    const markdown = readFileSync(join(directory, 'ru.md'), 'utf8');
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(markdown)?.[1];
    if (!header) throw new Error(`Missing frontmatter in ${directory}/ru.md`);
    const copy = translation.parse(parse(header));
    const filename = `catalogue-${slug}${extname(project.image)}`;
    covers.set(filename, readFileSync(join(root, 'src/assets/projects', project.image)));
    projects[slug] = { ...copy, image: filename };
  }

  for (const [file, data] of covers) writeChanged(join(images, file), data);
  const sorted = Object.fromEntries(Object.entries(projects).sort(([a], [b]) => a.localeCompare(b, 'en')));
  writeChanged(snapshot, Buffer.from(JSON.stringify(sorted, null, 2) + '\n'));
  return projects;
}
