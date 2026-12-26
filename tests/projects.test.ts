import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { stringify } from 'yaml';
import { readCatalogue, syncCatalogue } from '../src/lib/catalogue.ts';
import { readProjects, readSelection } from '../src/lib/projects.ts';

const tool = { title: 'Tool', summary: 'A tool', image: 'tool.avif', alt: 'Tool' };
const catalogue = { tool, other: { ...tool, title: 'Other' } };
const images = new Set([tool.image, 'night.avif']);

await test('saved projects and interactive previews work without the sibling repository', () => {
  const data = readCatalogue();
  const previews = readFileSync('src/content/project-previews.yaml', 'utf8');
  const slugs = Object.keys(data);
  const projects = readProjects(stringify(slugs), previews, data);
  assert.deepEqual(projects.map(({ slug }) => slug), slugs);
});

await test('slug order controls the landing, with optional per-project overrides', () => {
  const selection = '- other\n- slug: tool\n  summary: Custom';
  const previews = 'other:\n  preview: {type: zoom, show: Enlarge, reset: Reset}';
  const result = readProjects(selection, previews, catalogue, images);
  assert.deepEqual(result.map((project) => project.title), ['Other', 'Tool']);
  assert.equal(result[0]?.preview?.type, 'zoom');
  assert.deepEqual(result[1], { slug: 'tool', ...tool, summary: 'Custom' });
  assert.deepEqual(readProjects('[]', '{}', {}, images), []);
});

await test('rejects duplicate, unknown and malformed slugs and misspelled overrides', () => {
  assert.throws(() => readSelection('- tool\n- slug: tool'), /Duplicate slug/);
  assert.throws(() => readProjects('- typo', '{}', catalogue, images), /Unknown project "typo"/);
  for (const slug of ['../other', 'Tool Name', 'tool?x=3']) {
    assert.throws(() => readSelection(stringify([slug])));
  }
  assert.throws(() => readSelection('- slug: tool\n  summery: Typo'));
});

await test('images match exact filenames and two-state previews require both files and labels', () => {
  const swap = { type: 'swap', show: 'Next', reset: 'Previous', alt: 'Night' };
  const bad = [
    { image: 'missing.png' }, { image: 'Tool.avif' }, { image: '../photo.webp' },
    { preview: swap }, { preview: { ...swap, image: 'missing.avif' } },
    { preview: { type: 'zoom', show: 'Enlarge' } },
  ];
  for (const fields of bad) {
    assert.throws(() => readProjects('- tool', stringify({ tool: fields }), catalogue, images));
  }
  const preview = { ...swap, image: 'night.avif' };
  const [project] = readProjects('- tool', stringify({ tool: { preview } }), catalogue, images);
  assert.deepEqual(project?.preview, preview);
});

await test('camera controls keep the interface cover and require both scene files', () => {
  const preview = { type: 'camera', day: 'day.avif', night: 'night.avif' };
  const config = stringify({ tool: { preview } });
  assert.throws(() => readProjects('- tool', config, catalogue, images), /day.avif/);
  const [project] = readProjects('- tool', config, catalogue, new Set([...images, 'day.avif']));
  assert.deepEqual(project, { slug: 'tool', ...tool, preview });
});

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'landing-test-'));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const root = join(dir, 'catalogue');
  const folder = join(root, 'src/content/projects/tool');
  const assets = join(root, 'src/assets/projects');
  mkdirSync(folder, { recursive: true });
  mkdirSync(assets, { recursive: true });
  writeFileSync(join(assets, 'tool.avif'), 'fixture');
  writeFileSync(join(folder, 'project.yaml'), 'image: tool.avif\ndraft: false');
  writeFileSync(join(folder, 'ru.md'), '---\ntitle: Tool\nsummary: A tool\nalt: Tool\nkind: App\n---\nBody');
  return {
    folder, assets,
    options: { root, snapshot: join(dir, 'projects.json'), images: join(dir, 'images') },
  };
}

await test('catalogue changes update the cached title and image and work without the original source', (t) => {
  const { folder, assets, options } = fixture(t);
  const local = syncCatalogue('- tool', options);
  assert.deepEqual(local.tool, { ...tool, image: 'catalogue-tool.avif' });
  writeFileSync(join(folder, 'ru.md'), '---\r\ntitle: Updated\r\nsummary: A tool\r\nalt: Tool\r\n---');
  writeFileSync(join(assets, 'tool.avif'), 'new cover');
  const updated = syncCatalogue('- tool', options);
  assert.equal(updated.tool?.title, 'Updated');
  assert.equal(readFileSync(join(options.images, 'catalogue-tool.avif'), 'utf8'), 'new cover');
  assert.deepEqual(readCatalogue(options.snapshot), updated);
});

await test('drafts, missing covers and invalid projects never replace a good snapshot', (t) => {
  const { folder, options } = fixture(t);
  const before = syncCatalogue('- tool', options);
  writeFileSync(join(folder, 'project.yaml'), 'image: tool.avif\ndraft: true');
  assert.throws(() => syncCatalogue('- tool', options), /draft project/);
  writeFileSync(join(folder, 'project.yaml'), 'image: missing.avif');
  assert.throws(() => syncCatalogue('- tool', options), /missing.avif/);
  writeFileSync(join(folder, 'project.yaml'), 'image: ../tool.avif');
  assert.throws(() => syncCatalogue('- tool', options), /image filename/);
  assert.throws(() => syncCatalogue('- missing', options), /Unknown catalogue project/);
  assert.deepEqual(readCatalogue(options.snapshot), before);
});
