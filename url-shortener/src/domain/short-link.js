const { ValidationError } = require('./errors');

const CUSTOM_ALIAS = /^[A-Za-z0-9_-]{3,30}$/;

class ShortLink {
  constructor(code, originalUrl, createdAt, expiresAt = null) {
    if (!CUSTOM_ALIAS.test(code)) {
      throw new ValidationError('Code must have 3-30 letters, digits, _ or -.');
    }
    if (typeof originalUrl !== 'string' || originalUrl.length === 0) {
      throw new ValidationError('Original URL must be a non-empty string.');
    }
    if (!(createdAt instanceof Date) || Number.isNaN(createdAt.getTime())) {
      throw new ValidationError('Created time must be a valid date.');
    }
    if (expiresAt !== null &&
        (!(expiresAt instanceof Date) || Number.isNaN(expiresAt.getTime()))) {
      throw new ValidationError('Expiry must be a valid date or null.');
    }

    this.code = code;
    this.originalUrl = originalUrl;
    this.createdAt = new Date(createdAt);
    this.expiresAt = expiresAt === null ? null : new Date(expiresAt);
    this.enabled = true;
    this.clickCount = 0;
    this.lastVisitedAt = null;
  }

  isExpired(now) {
    return this.expiresAt !== null && now >= this.expiresAt;
  }

  recordVisit(visitedAt) {
    this.clickCount += 1;
    this.lastVisitedAt = new Date(visitedAt);
  }

  disable() {
    this.enabled = false;
  }
}

module.exports = { ShortLink, CUSTOM_ALIAS };
