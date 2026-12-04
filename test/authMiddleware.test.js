const test = require('node:test');
const assert = require('node:assert/strict');
const { requireAuth } = require('../middleware/auth');

function response() {
  return {
    headers: {},
    statusCode: 200,
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    redirect(url) {
      this.redirectedTo = url;
      return this;
    }
  };
}

test('authenticated pages are not cached by the browser', () => {
  const res = response();
  let continued = false;

  requireAuth({ session: { user: { id: 1 } }, path: '/dashboard' }, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(res.headers['Cache-Control'], 'no-store, no-cache, must-revalidate, private');
  assert.equal(res.headers.Pragma, 'no-cache');
  assert.equal(res.headers.Expires, '0');
});

test('unauthenticated browser-back requests cannot render private pages', () => {
  const res = response();

  requireAuth({ session: {}, path: '/dashboard' }, res, () => {
    assert.fail('Unauthenticated request must not continue to the private page.');
  });

  assert.equal(res.redirectedTo, '/login');
  assert.equal(res.headers['Cache-Control'], 'no-store, no-cache, must-revalidate, private');
});
