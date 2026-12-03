const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const file of ['Presentation.html', 'index.html', 'ClientDeck.html']) {
  test(file + ' inline JavaScript parses after Apps Script template substitution', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)]
      .map(match => match[1])
      .filter(source => source.trim());

    assert.ok(scripts.length > 0, 'expected at least one non-empty inline script block');

    scripts.forEach((source, index) => {
      const normalized = source.replace(/<\?!=\s*[\s\S]*?\?>/g, "'__APPS_SCRIPT_TEMPLATE_VALUE__'");
      assert.ok(!/<\?/.test(normalized), 'unhandled Apps Script template tag in inline script');
      assert.doesNotThrow(
        () => new vm.Script(normalized, { filename: file + ':inline-script-' + (index + 1) }),
        'inline script block ' + (index + 1) + ' must be syntactically valid'
      );
    });
  });
}


for (const file of ['Code.gs', 'Database.gs', 'Security.gs', 'Governance.gs']) {
  test(file + ' server-side JavaScript parses', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotThrow(
      () => new vm.Script(source, { filename: file }),
      file + ' must be syntactically valid JavaScript'
    );
  });
}
