import { z } from 'astro/zod';
import { parse } from 'yaml';

const text = z.string().trim().min(1);
const pullRequest = text.regex(
  /^https:\/\/github\.com\/[\w-]+\/(?!\.{1,2}\/)[\w.-]+\/pull\/[1-9]\d*\/?$/,
  'Expected a GitHub pull request URL',
).transform((url) => url.replace(/\/$/, ''));

const contribution = z.strictObject({
  project: text,
  pr: pullRequest,
  summary: text,
});

export type Contribution = z.infer<typeof contribution>;

const contributions = z.array(contribution).refine(
  (items) => new Set(items.map(({ pr }) => pr.toLowerCase())).size === items.length,
  'Duplicate PR in contributions.yaml',
);

export function readContributions(source: string) {
  return contributions.parse(parse(source));
}
