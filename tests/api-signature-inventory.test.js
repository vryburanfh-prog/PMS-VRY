'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE3_API_SIGNATURES.json'), 'utf8'));

test('Phase 3 API signature manifest matches all top-level Apps Script api* declarations', () => {
  const actual = [];
  for (const file of manifest.generatedFrom) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const matches = [...source.matchAll(/^function\\s+(api[A-Za-z0-9_]+)\\s*\\(([^)]*)\\)\\s*\\{/gm)];
    for (const match of matches) {
      actual.push({
        file,
        name: match[1],
        parameters: match[2].split(',').map(value => value.trim()).filter(Boolean)
      });
    }
  }
  const expected = manifest.endpoints.map(({ file, name, parameters }) => ({ file, name, parameters }));
  const sort = values => values.sort((a, b) => a.file.localeCompare(b.file) || a.name.localeCompare(b.name));
  assert.deepEqual(sort(actual), sort(expected));
  assert.equal(manifest.applicationEndpointCount, 89);
  assert.equal(manifest.securityEntryPointCount, 4);
  assert.equal(manifest.count, 93);
});

test('public client deck exception is explicitly identified in the signature inventory', () => {
  const endpoint = manifest.endpoints.find(item => item.name === 'apiGetPublishedClientDeckByToken');
  assert.ok(endpoint);
  assert.equal(endpoint.guard, 'public bearer-token projection');
});
