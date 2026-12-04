const test = require('node:test');
const assert = require('node:assert/strict');
const { isDate } = require('../services/dateService');

test('accepts real ISO calendar dates', () => {
  assert.equal(isDate('2024-02-29'), true);
  assert.equal(isDate('2025-02-29'), false);
  assert.equal(isDate('2025-13-01'), false);
  assert.equal(isDate('2025-1-01'), false);
});
