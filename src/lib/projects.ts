import { readdirSync } from 'node:fs';
import { z } from 'astro/zod';
import { parse } from 'yaml';

export const imageDirectory = 'public/assets/img/projects';
const text = z.string().trim().min(1);
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Expected a catalogue slug');
export const image = text.regex(/^[\w-][\w.-]*\.(?:avif|webp|png|jpe?g)$/, 'Expected an image filename');

export const translation = z.object({ title: text, summary: text, alt: text });
const cover = z.strictObject({ ...translation.shape, image });
export const catalogueSchema = z.record(slug, cover);
export type Catalogue = z.infer<typeof catalogueSchema>;

const labels = { show: text, reset: text };
const preview = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('camera'), day: image, night: image }),
  z.strictObject({ type: z.literal('zoom'), ...labels }),
  z.strictObject({ type: z.enum(['swap', 'light']), ...labels, image, alt: text }),
]);
const card = cover.extend({ slug, preview: preview.optional() });
const overrides = card.omit({ slug: true }).partial();
const selection = z.array(z.union([
  slug.transform((slug) => ({ slug })),
  overrides.extend({ slug }),
])).refine(
  (items) => new Set(items.map(({ slug }) => slug)).size === items.length,
  'Duplicate slug in projects.yaml',
);

export function readSelection(source: string) {
  return selection.parse(parse(source));
}

function projectImages() {
  const entries = readdirSync(imageDirectory, { withFileTypes: true });
  return new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));
}

export function readProjects(
  source: string,
  previews: string,
  catalogue: Catalogue,
  available: ReadonlySet<string> = projectImages(),
) {
  const defaults = z.record(slug, overrides).parse(parse(previews));
  return readSelection(source).map((item) => {
    const { slug } = item;
    const project = catalogue[slug];
    if (!Object.hasOwn(catalogue, slug) || !project) {
      throw new Error(`Unknown project "${slug}". Check projects.yaml or run npm run sync:catalogue with the catalogue available.`);
    }
    const result = card.parse({ ...project, ...defaults[slug], ...item });
    const files = [result.image];
    const effect = result.preview;
    if (effect?.type === 'camera') files.push(effect.day, effect.night);
    if (effect && 'image' in effect) files.push(effect.image);
    for (const file of files) {
      if (!available.has(file)) {
        throw new Error(`projects.yaml (${slug}) missing ${imageDirectory}/${file}`);
      }
    }
    return result;
  });
}
