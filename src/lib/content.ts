import { statSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';

const text = z.string().trim().min(1);
const pullRequest = text.regex(
  /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/[1-9]\d*\/?$/,
  'Expected a GitHub pull request URL',
).transform((url) => url.replace(/\/$/, ''));

const contribution = z.strictObject({
  project: text,
  pr: pullRequest,
  summary: text,
});

export type Contribution = z.infer<typeof contribution>;

const image = text
  .regex(/^[\w-][\w.-]*\.(?:avif|webp|png|jpe?g)$/, 'Expected an image filename')
  .pipe(z.string().refine(
    (file) => statSync(join('public/assets/img/projects', file), { throwIfNoEntry: false })?.isFile(),
    { error: 'Missing image in public/assets/img/projects' },
  ));

const labels = { show: text, reset: text };
const preview = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('zoom'), ...labels }),
  z.strictObject({ type: z.enum(['swap', 'light']), ...labels, image, alt: text }),
]);

const project = z.strictObject({
  slug: text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Expected a catalogue slug'),
  title: text,
  summary: text,
  image,
  alt: text,
  preview: preview.optional(),
});

const contributions = z.array(contribution).refine(
  (items) => new Set(items.map(({ pr }) => pr.toLowerCase())).size === items.length,
  'Duplicate PR in contributions.yaml',
);
const projects = z.array(project).refine(
  (items) => new Set(items.map(({ slug }) => slug)).size === items.length,
  'Duplicate slug in projects.yaml',
);

export function readContributions(source: string) {
  return contributions.parse(parse(source));
}

export function readProjects(source: string) {
  return projects.parse(parse(source));
}
