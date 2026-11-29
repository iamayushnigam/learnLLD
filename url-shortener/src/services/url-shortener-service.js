const { ShortLink } = require('../domain/short-link');
const {
  CodeGenerationError,
  LinkDisabledError,
  LinkExpiredError,
  ShortCodeNotFoundError,
  ShortCodeTakenError,
  ValidationError,
} = require('../domain/errors');
const { CUSTOM_ALIAS } = require('../domain/short-link');

const MAX_CODE_ATTEMPTS = 10;

class UrlShortenerService {
  constructor(options) {
    if (!options) {
      throw new ValidationError('Service options are required.');
    }

    const repository = options.repository;
    const codeGenerator = options.codeGenerator;
    const clock = options.clock === undefined ? () => new Date() : options.clock;

    if (
      typeof repository?.save !== 'function' ||
      typeof repository?.findByCode !== 'function' ||
      typeof repository?.exists !== 'function'
    ) {
      throw new ValidationError('Repository must provide save, findByCode, and exists methods.');
    }
    if (typeof codeGenerator?.generate !== 'function') {
      throw new ValidationError('Code generator must provide a generate method.');
    }
    if (typeof clock !== 'function') {
      throw new ValidationError('Clock must be a function.');
    }

    this.repository = repository;
    this.codeGenerator = codeGenerator;
    this.baseUrl = this.#validateBaseUrl(options.baseUrl);
    this.clock = clock;
  }

  shorten(originalUrl, customAlias = null, expiresAt = null) {
    const normalizedUrl = this.#validateUrl(originalUrl);
    const createdAt = this.#getCurrentTime();
    const expiry = this.#validateExpiry(expiresAt, createdAt);
    let code;

    if (customAlias === null) {
      code = this.#generateUnusedCode();
    } else {
      if (typeof customAlias !== 'string' || !CUSTOM_ALIAS.test(customAlias)) {
        throw new ValidationError('Alias must have 3-30 letters, digits, _ or -.');
      }
      if (this.repository.exists(customAlias)) {
        throw new ShortCodeTakenError(`The alias "${customAlias}" is already used.`);
      }
      code = customAlias;
    }

    const link = new ShortLink(code, normalizedUrl, createdAt, expiry);
    this.repository.save(link);
    return this.#toResponse(link);
  }

  resolve(code) {
    const link = this.#getLink(code);
    const now = this.#getCurrentTime();
    if (!link.enabled) throw new LinkDisabledError(`The link "${code}" is disabled.`);
    if (link.isExpired(now)) throw new LinkExpiredError(`The link "${code}" has expired.`);
    link.recordVisit(now);
    this.repository.save(link);
    return link.originalUrl;
  }

  getStats(code) {
    return this.#toResponse(this.#getLink(code));
  }

  disable(code) {
    const link = this.#getLink(code);
    link.disable();
    this.repository.save(link);
    return this.#toResponse(link);
  }

  #getLink(code) {
    const link = this.repository.findByCode(code);
    if (!link) throw new ShortCodeNotFoundError(`No short link exists for "${code}".`);
    return link;
  }

  #generateUnusedCode() {
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const code = this.codeGenerator.generate();
      if (typeof code !== 'string' || !CUSTOM_ALIAS.test(code)) {
        throw new CodeGenerationError('Code generator returned an invalid code.');
      }
      if (!this.repository.exists(code)) return code;
    }
    throw new CodeGenerationError('Could not generate an unused short code.');
  }

  #validateUrl(value) {
    if (typeof value !== 'string') throw new ValidationError('originalUrl must be a string.');
    let url;

    try {
      url = new URL(value);
    } catch {
      throw new ValidationError('originalUrl must be a valid http or https URL.');
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new ValidationError('originalUrl must be a valid http or https URL.');
    }
    return url.toString();
  }

  #validateBaseUrl(value) {
    if (typeof value !== 'string') {
      throw new ValidationError('baseUrl must be a valid http or https URL.');
    }

    let url;
    try {
      url = new URL(value);
    } catch {
      throw new ValidationError('baseUrl must be a valid http or https URL.');
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new ValidationError('baseUrl must be a valid http or https URL.');
    }
    if (url.search || url.hash) {
      throw new ValidationError('baseUrl must not include a query or fragment.');
    }
    return url.toString().replace(/\/$/, '');
  }

  #getCurrentTime() {
    const now = this.clock();
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
      throw new ValidationError('Clock must return a valid date.');
    }
    return now;
  }

  #validateExpiry(value, now) {
    if (value === undefined || value === null) return null;
    let expiresAt;

    try {
      expiresAt = new Date(value);
    } catch {
      throw new ValidationError('expiresAt must be a future date.');
    }
    if (Number.isNaN(expiresAt.valueOf()) || expiresAt <= now) {
      throw new ValidationError('expiresAt must be a future date.');
    }
    return expiresAt;
  }

  #toResponse(link) {
    return Object.freeze({
      code: link.code,
      shortUrl: `${this.baseUrl}/${link.code}`,
      originalUrl: link.originalUrl,
      createdAt: new Date(link.createdAt),
      expiresAt: link.expiresAt ? new Date(link.expiresAt) : null,
      enabled: link.enabled,
      clickCount: link.clickCount,
      lastVisitedAt: link.lastVisitedAt ? new Date(link.lastVisitedAt) : null,
    });
  }
}

module.exports = { UrlShortenerService };
