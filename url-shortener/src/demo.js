const { InMemoryLinkRepository, SequentialCodeGenerator, UrlShortenerService } = require('./');

const shortener = new UrlShortenerService({
  repository: new InMemoryLinkRepository(),
  codeGenerator: new SequentialCodeGenerator(),
  baseUrl: 'https://tiny.example',
});

const link = shortener.shorten(
  'https://www.example.com/articles/how-url-shorteners-work?part=1',
  'learn-url',
);

console.log('New tiny link:', link.shortUrl);
console.log('Where it sends us:', shortener.resolve(link.code));
console.log('Tiny-link report:', shortener.getStats(link.code));
