import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stringify } from 'yaml';
import { readContributions, readProjects } from '../src/lib/content.ts';

const change = {
  project: 'Tool',
  pr: 'https://github.com/example/tool/pull/42',
  summary: 'Added a new option.',
};
const project = {
  title: 'Tool',
  slug: 'tool-2',
  summary: 'A tool.',
  image: 'tool.avif',
  alt: 'Tool',
};
const images = new Set([project.image]);

await test('both editable lists pass validation without running Astro', () => {
  readContributions(readFileSync('src/content/contributions.yaml', 'utf8'));
  readProjects(readFileSync('src/content/projects.yaml', 'utf8'));
});

await test('both sections accept an empty list', () => {
  assert.deepEqual(readContributions('[]'), []);
  assert.deepEqual(readProjects('[]'), []);
});

await test('PRs retain author order, including multiple PRs for the same repository', () => {
  const other = { ...change, pr: 'https://github.com/example/tool/pull/3' };
  const input = [{ ...change, pr: change.pr + '/' }, other];
  assert.deepEqual(readContributions(stringify(input)), [change, other]);
});

await test('rejects issue links, invalid numbers, missing descriptions and duplicate PRs', () => {
  for (const pr of ['https://github.com/example/tool/issues/5', 'https://github.com/example/tool/pull/0', 'https://example.net/pull/1']) {
    assert.throws(() => readContributions(stringify([{ ...change, pr }])), /GitHub pull request/);
  }
  assert.throws(() => readContributions(stringify([{ ...change, summary: ' ' }])));
  assert.throws(() => readContributions(stringify([change, { ...change, pr: change.pr + '/' }])), /Duplicate PR/);
});

await test('new projects need no preview or client script changes', () => {
  const input = [project, { ...project, slug: 'another-project' }];
  assert.deepEqual(readProjects(stringify(input), images), input);
});

await test('rejects duplicate or invalid slugs and unknown fields', () => {
  assert.throws(() => readProjects(stringify([project, project]), images), /Duplicate slug/);
  for (const slug of ['../other', 'Tool Name', 'tool?x=3']) {
    assert.throws(() => readProjects(stringify([{ ...project, slug }]), images), /catalogue slug/);
  }
  assert.throws(() => readProjects(stringify([{ ...project, summery: 'Typo' }]), images));
});

await test('images must exist and two-state previews require both files and labels', () => {
  const swap = { type: 'swap', show: 'Next', reset: 'Previous', alt: 'Night' };
  const bad = [
    { image: 'missing.png' },
    { image: 'Tool.avif' },
    { image: '../photo.webp' },
    { preview: swap },
    { preview: { ...swap, image: 'missing.avif' } },
    { preview: { type: 'zoom', show: 'Enlarge' } },
  ];
  for (const fields of bad) {
    assert.throws(() => readProjects(stringify([{ ...project, ...fields }]), images));
  }
});
