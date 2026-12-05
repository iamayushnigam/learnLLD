const { test } = require('node:test');
const assert = require('node:assert/strict');
const { InvalidCapacityError, LruCache } = require('../src');

test('stores and retrieves values', () => {
  const cache = new LruCache(2);

  cache.put('a', 1);
  cache.put('b', 2);

  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('missing'), undefined);
});

test('evicts the least recently used entry after a capacity overflow', () => {
  const cache = new LruCache(2);

  cache.put('a', 1);
  cache.put('b', 2);
  cache.get('a');
  cache.put('c', 3);

  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);
  assert.deepEqual(cache.keys(), ['c', 'a']);
});

test('a get marks an entry as recently used', () => {
  const cache = new LruCache(2);
  cache.put('a', 1);
  cache.put('b', 2);

  assert.equal(cache.get('a'), 1);
  cache.put('c', 3);

  assert.equal(cache.get('b'), undefined);
  assert.deepEqual(cache.keys(), ['c', 'a']);
});

test('updating an existing key changes its value and recency', () => {
  const cache = new LruCache(2);
  cache.put('a', 1);
  cache.put('b', 2);

  cache.put('a', 10);
  cache.put('c', 3);

  assert.equal(cache.get('a'), 10);
  assert.equal(cache.get('b'), undefined);
});

test('peek does not change recency', () => {
  const cache = new LruCache(2);
  cache.put('a', 1);
  cache.put('b', 2);

  assert.equal(cache.peek('a'), 1);
  cache.put('c', 3);

  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.get('b'), 2);
});

test('remove and clear update size and entries', () => {
  const cache = new LruCache(3);
  cache.put('a', 1);
  cache.put('b', 2);

  assert.equal(cache.remove('a'), true);
  assert.equal(cache.remove('missing'), false);
  assert.equal(cache.size, 1);

  cache.clear();
  assert.equal(cache.size, 0);
  assert.deepEqual(cache.keys(), []);
});

test('requires a positive integer capacity', () => {
  assert.throws(() => new LruCache(0), InvalidCapacityError);
  assert.throws(() => new LruCache(-1), InvalidCapacityError);
  assert.throws(() => new LruCache(1.5), InvalidCapacityError);
});
