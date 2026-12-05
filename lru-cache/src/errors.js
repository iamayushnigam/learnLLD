class LruCacheError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LruCacheError';
  }
}

class InvalidCapacityError extends LruCacheError {
  constructor(message = 'Capacity must be a positive integer') {
    super(message);
    this.name = 'InvalidCapacityError';
  }
}

module.exports = {
  LruCacheError,
  InvalidCapacityError,
};
