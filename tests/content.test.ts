import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stringify } from 'yaml';
import { readContacts, readContributions } from '../src/lib/content.ts';

const change = {
  project: 'Tool',
  pr: 'https://github.com/example/tool/pull/42',
  summary: 'Added a new option.',
};

await test('contact details use a valid mailbox and HTTPS destinations', () => {
  const source = readFileSync('src/content/contacts.yaml', 'utf8');
  const contacts = readContacts(source);
  const updated = { ...contacts, email: 'new@example.org' };
  assert.equal(readContacts(stringify(updated)).email, updated.email);
  assert.throws(() => readContacts(stringify({ ...contacts, email: 'missing-domain' })));
  assert.throws(() => readContacts(stringify({ ...contacts, telegram: 'javascript:void(0)' })));
  assert.throws(() => readContacts(stringify({ ...contacts, taplink: 'https://taplink.cc.example.org/user' })));
  assert.throws(() => readContacts(stringify({ ...contacts, taplink: 'http://taplink.cc/user' })));
  assert.throws(() => readContacts(stringify({ ...contacts, catalogue: 'https://example.org/ru' })));
});

await test('the contribution list is valid and can be empty', () => {
  readContributions(readFileSync('src/content/contributions.yaml', 'utf8'));
  assert.deepEqual(readContributions('[]'), []);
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
