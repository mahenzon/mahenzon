import { readFileSync } from 'node:fs';
import { syncCatalogue } from '../src/lib/catalogue.ts';
import { readProjects } from '../src/lib/projects.ts';

const source = readFileSync('src/content/projects.yaml', 'utf8');
const previews = readFileSync('src/content/project-previews.yaml', 'utf8');
const projects = readProjects(source, previews, syncCatalogue(source));
console.log('Featured projects:', projects.map(({ title }) => title).join(', '));
