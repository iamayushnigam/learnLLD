const { LruCache } = require('./');

const cache = new LruCache(2);

cache.put('apple', 10);
cache.put('banana', 20);
console.log('get apple:', cache.get('apple'));
cache.put('cherry', 30);

console.log('get banana:', cache.get('banana'));
console.log('get cherry:', cache.get('cherry'));
console.log('keys from oldest to newest:', cache.keys().reverse());
