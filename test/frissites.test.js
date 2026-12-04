import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verzioKiolvas } from '../src/frissites.js';

test('verzió kiolvasása az index.html-ből', () => {
  assert.equal(verzioKiolvas('<script type="module" src="dist/app.js?v=00e85d4a12"></script>'), '00e85d4a12');
  assert.equal(verzioKiolvas('<html>nincs</html>'), '');
  assert.equal(verzioKiolvas(null), '');
});
