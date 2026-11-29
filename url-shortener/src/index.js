const { ShortLink } = require('./domain/short-link');
const errors = require('./domain/errors');
const { InMemoryLinkRepository } = require('./repositories/in-memory-link-repository');
const { SequentialCodeGenerator } = require('./strategies/code-generator');
const { UrlShortenerService } = require('./services/url-shortener-service');

module.exports = {
  ShortLink,
  InMemoryLinkRepository,
  SequentialCodeGenerator,
  UrlShortenerService,
  ...errors,
};
