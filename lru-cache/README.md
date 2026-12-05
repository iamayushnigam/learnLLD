# LRU Cache LLD — JavaScript

This project implements a least recently used (LRU) cache as a small, runnable
Low-Level Design example. It uses CommonJS (`require` and `module.exports`) and
has no third-party dependencies.

## Run it

Requires Node.js 20 or later.

```bash
cd lru-cache
npm test
npm start
```

## Requirements

The cache has a fixed positive capacity.

- `get(key)` returns the cached value or `undefined`.
- A successful `get` makes the entry most recently used.
- `put(key, value)` inserts or updates an entry.
- Putting into an already-full cache removes the least recently used entry.
- Updating an existing key also makes it most recently used.
- `peek(key)` reads a value without changing recency.
- `remove(key)` deletes a known key and reports whether it existed.
- `clear()` removes every entry.
- `size` reports the number of entries and `capacity` reports the limit.

Not included: TTL expiry, disk persistence, distributed caching, or concurrency
control. Those concerns can be added after defining the interview requirements.

## Public API

```js
const { LruCache } = require('./src');

const cache = new LruCache(2);

cache.put('a', 1);
cache.put('b', 2);
cache.get('a');       // 1; order is now b -> a
cache.put('c', 3);    // evicts b

cache.peek('a');      // 1; recency is unchanged
cache.remove('a');    // true
cache.clear();
```

`get` and `peek` differ only when a key exists: `get` updates recency, while
`peek` does not.

## Design

Use two structures together:

1. A `Map` provides average O(1) lookup by key.
2. A doubly linked list orders entries from least to most recently used.

The head is the most recently used node and the tail is the least recently used
node. Each cache entry appears in both structures, so one node can be found,
updated, moved, or removed in constant time.

## UML class diagram

```mermaid
classDiagram
  class LruCache {
    -capacity number
    -entries Map
    -head CacheNode
    -tail CacheNode
    +size number
    +get(key) any
    +put(key, value) void
    +peek(key) any
    +remove(key) boolean
    +clear() void
    +keys() key[]
  }

  class CacheNode {
    +key any
    +value any
    +previous CacheNode
    +next CacheNode
  }

  class InvalidCapacityError

  LruCache "1" *-- "0..capacity" CacheNode : owns linked entries
  LruCache --> InvalidCapacityError : rejects bad capacity
```

The `Map` stores key-to-node references. The linked list stores node-to-node
references only. Although both structures participate in each entry, the key
is not duplicated in separate application objects.

## Sequence diagram: get

```mermaid
sequenceDiagram
  actor Caller
  participant LruCache
  participant Map
  participant DoublyLinkedList

  Caller->>LruCache: get(key)
  LruCache->>Map: find node by key
  alt key missing
    Map-->>LruCache: undefined
    LruCache-->>Caller: undefined
  else key exists
    Map-->>LruCache: node
    LruCache->>DoublyLinkedList: unlink node
    LruCache->>DoublyLinkedList: add node at head
    LruCache-->>Caller: node.value
  end
```

## Sequence diagram: put

```mermaid
sequenceDiagram
  actor Caller
  participant LruCache
  participant Map
  participant DoublyLinkedList

  Caller->>LruCache: put(key, value)
  LruCache->>Map: find existing node
  alt key exists
    Map-->>LruCache: node
    LruCache->>node: update value
    LruCache->>DoublyLinkedList: move node to head
  else key is new
    LruCache->>Map: create and store node
    LruCache->>DoublyLinkedList: add node at head
    alt cache exceeds capacity
      LruCache->>DoublyLinkedList: identify tail
      LruCache->>DoublyLinkedList: unlink tail
      LruCache->>Map: delete tail key
    end
  end
  LruCache-->>Caller: void
```

## Complexity

| Operation | Average time | Space |
| --- | ---: | --- |
| `get` | O(1) | O(1) |
| `put` | O(1) | O(1) per entry |
| `peek` | O(1) | O(1) |
| `remove` | O(1) | O(1) |
| `clear` | O(1) to discard references | O(1) |

Overall cache space is O(capacity). JavaScript's `Map` and object references
determine the practical memory cost.

## Interview edge cases

- Capacity must be a positive integer.
- A cache miss must not create or reorder an entry.
- Updating a key must not add a duplicate.
- The last remaining entry can be both head and tail.
- Evicting after an insert must remove the old tail, not merely the new node.
- `peek` does not affect eviction order.
- `undefined` is an ambiguous value if callers need to distinguish a cached
  `undefined` from a miss. In this example, keys with `undefined` values are
  still present but `get` has the same return shape as a miss.

## Files

- [`src/lru-cache.js`](./src/lru-cache.js) — map and doubly linked list implementation.
- [`src/errors.js`](./src/errors.js) — capacity validation error.
- [`src/demo.js`](./src/demo.js) — short usage example.
- [`test/lru-cache.test.js`](./test/lru-cache.test.js) — behavior and edge-case tests.
