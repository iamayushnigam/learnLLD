const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  InMemoryLinkRepository,
  CodeGenerationError,
  LinkDisabledError,
  LinkExpiredError,
  SequentialCodeGenerator,
  ShortLink,
  ShortCodeNotFoundError,
  ShortCodeTakenError,
  UrlShortenerService,
  ValidationError,
} = require('../src');

function createShortener() {
  let now = new Date('2026-01-01T10:00:00.000Z');
  const repository = new InMemoryLinkRepository();
  const service = new UrlShortenerService({
    repository,
    codeGenerator: new SequentialCodeGenerator(),
    baseUrl: 'https://sho.rt/',
    clock: () => now,
  });
  return {
    service,
    repository,
    setTime: (time) => { now = new Date(time); },
  };
}

test('creates an automatic tiny URL and resolves it', () => {
  const { service } = createShortener();
  const link = service.shorten('https://example.com/a?hello=world');
  assert.equal(link.shortUrl, 'https://sho.rt/000001');
  assert.equal(service.resolve(link.code), 'https://example.com/a?hello=world');
});

test('supports a custom alias and prevents duplicate aliases', () => {
  const { service } = createShortener();
  const link = service.shorten('https://example.com', 'my-link');
  assert.equal(link.code, 'my-link');
  assert.throws(() => service.shorten('https://other.example', 'my-link'), ShortCodeTakenError);
});

test('counts every successful visit', () => {
  const { service, setTime } = createShortener();
  const link = service.shorten('https://example.com');
  service.resolve(link.code);
  setTime('2026-01-01T11:00:00.000Z');
  service.resolve(link.code);
  const stats = service.getStats(link.code);
  assert.equal(stats.clickCount, 2);
  assert.equal(stats.lastVisitedAt.toISOString(), '2026-01-01T11:00:00.000Z');
});

test('does not resolve expired or disabled links', () => {
  const { service, setTime } = createShortener();
  const expiring = service.shorten('https://example.com', null, '2026-01-01T10:10:00.000Z');
  setTime('2026-01-01T10:10:00.000Z');
  assert.throws(() => service.resolve(expiring.code), LinkExpiredError);
  const active = service.shorten('https://another.example');
  service.disable(active.code);
  assert.throws(() => service.resolve(active.code), LinkDisabledError);
});

test('validates input and reports a missing code', () => {
  const { service } = createShortener();
  assert.throws(() => service.shorten('ftp://example.com'), ValidationError);
  assert.throws(() => service.shorten('https://example.com', 'no spaces!'), ValidationError);
  assert.throws(
    () => service.shorten('https://example.com', null, 'not-a-date'),
    ValidationError,
  );
  assert.throws(() => service.resolve('missing'), ShortCodeNotFoundError);
});

test('validates the public base URL and the injected clock', () => {
  const { repository } = createShortener();
  assert.throws(() => new UrlShortenerService({
    repository,
    codeGenerator: new SequentialCodeGenerator(),
    baseUrl: 'ftp://sho.rt',
  }), ValidationError);

  const service = new UrlShortenerService({
    repository,
    codeGenerator: new SequentialCodeGenerator(),
    baseUrl: 'https://sho.rt',
    clock: () => 'not-a-date',
  });
  assert.throws(() => service.shorten('https://example.com'), ValidationError);
});

test('rejects an invalid code from a custom generator', () => {
  const { repository } = createShortener();
  const service = new UrlShortenerService({
    repository,
    codeGenerator: { generate: () => 'not allowed!' },
    baseUrl: 'https://sho.rt',
  });

  assert.throws(() => service.shorten('https://example.com'), CodeGenerationError);
});

test('retries generated codes that are already in use', () => {
  const { service, repository } = createShortener();
  repository.save(new ShortLink(
    '000001',
    'https://existing.example',
    new Date('2026-01-01T09:00:00.000Z'),
  ));

  const link = service.shorten('https://new.example');

  assert.equal(link.code, '000002');
});

test('fails clearly when a generator keeps returning a used code', () => {
  const { repository } = createShortener();
  repository.save(new ShortLink(
    'taken',
    'https://existing.example',
    new Date('2026-01-01T09:00:00.000Z'),
  ));
  const service = new UrlShortenerService({
    repository,
    codeGenerator: { generate: () => 'taken' },
    baseUrl: 'https://sho.rt',
    clock: () => new Date('2026-01-01T10:00:00.000Z'),
  });

  assert.throws(() => service.shorten('https://new.example'), CodeGenerationError);
});
