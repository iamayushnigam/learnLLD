const { InvalidCapacityError } = require('./errors');

class CacheNode {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.previous = null;
    this.next = null;
  }
}

class LruCache {
  #capacity;
  #entries = new Map();
  #head = null;
  #tail = null;

  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new InvalidCapacityError();
    }
    this.#capacity = capacity;
  }

  get capacity() {
    return this.#capacity;
  }

  get size() {
    return this.#entries.size;
  }

  get(key) {
    const node = this.#entries.get(key);
    if (!node) {
      return undefined;
    }

    this.#moveToMostRecentlyUsed(node);
    return node.value;
  }

  put(key, value) {
    const existing = this.#entries.get(key);
    if (existing) {
      existing.value = value;
      this.#moveToMostRecentlyUsed(existing);
      return;
    }

    const node = new CacheNode(key, value);
    this.#entries.set(key, node);
    this.#addToMostRecentlyUsed(node);

    if (this.#entries.size > this.#capacity) {
      this.#removeLeastRecentlyUsed();
    }
  }

  peek(key) {
    const node = this.#entries.get(key);
    return node ? node.value : undefined;
  }

  remove(key) {
    const node = this.#entries.get(key);
    if (!node) {
      return false;
    }

    this.#unlink(node);
    this.#entries.delete(key);
    return true;
  }

  clear() {
    this.#entries.clear();
    this.#head = null;
    this.#tail = null;
  }

  keys() {
    const result = [];
    let node = this.#head;
    while (node) {
      result.push(node.key);
      node = node.next;
    }
    return result;
  }

  #addToMostRecentlyUsed(node) {
    node.previous = null;
    node.next = this.#head;

    if (this.#head) {
      this.#head.previous = node;
    } else {
      this.#tail = node;
    }

    this.#head = node;
  }

  #moveToMostRecentlyUsed(node) {
    if (node === this.#head) {
      return;
    }
    this.#unlink(node);
    this.#addToMostRecentlyUsed(node);
  }

  #unlink(node) {
    if (node.previous) {
      node.previous.next = node.next;
    } else {
      this.#head = node.next;
    }

    if (node.next) {
      node.next.previous = node.previous;
    } else {
      this.#tail = node.previous;
    }

    node.previous = null;
    node.next = null;
  }

  #removeLeastRecentlyUsed() {
    if (!this.#tail) {
      return;
    }

    const removedKey = this.#tail.key;
    this.#unlink(this.#tail);
    this.#entries.delete(removedKey);
  }
}

module.exports = { LruCache };
