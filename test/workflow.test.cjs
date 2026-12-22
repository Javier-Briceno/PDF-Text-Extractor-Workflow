const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const { nodes, connections } = JSON.parse(readFileSync(
  'Text Extractor from PDFs.json', 'utf8'));

test('workflow has no credential references', () => {
  for (const node of nodes) assert.equal(node.credentials, undefined, node.name);
});

test('a cache hit reaches the database result and skips Mathpix', () => {
  const branch = 'File Uplodaded Before?';
  const condition = nodes.find(node => node.name === branch).parameters.conditions.conditions;
  assert.equal(condition.length, 1);
  assert.equal(condition[0].leftValue, '={{ $json.exists === true }}');
  assert.equal(condition[0].operator.operation, 'true');

  const visited = new Set();
  function visit(name) {
    if (visited.has(name)) return;
    visited.add(name);
    const node = nodes.find(n => n.name === name);
    assert.ok(node && !node.disabled, name);
    assert.doesNotMatch(node.parameters.url ?? '', /mathpix/i);
    const outputs = connections[name]?.main ?? [];
    const edges = name === branch ? outputs[0] : outputs.flat();
    for (const edge of edges) visit(edge.node);
  }

  visit('When Executed by Another Workflow');
  for (const name of ['Crypto', 'Search File Name', branch, 'Retrieve File From DB']) {
    assert.ok(visited.has(name), name);
  }
});
