# URL Shortener LLD — JavaScript

This project is a small, runnable **Low-Level Design (LLD)** for a URL shortener. It is written in CommonJS (`require` and `module.exports`) and explained for learning the design as well as preparing for an interview.

## What are we building?

Suppose a long web address is a very long street address. We give it a short nickname:

```text
Long URL:  https://www.example.com/articles/how-url-shorteners-work?part=1
Short URL: https://sho.rt/learn-url
```

When somebody opens the short URL, the application finds the saved nickname and returns the original URL. A web server would then send an HTTP redirect (usually `302`) to the browser. This repository implements the design and application logic; it does **not** include an HTTP server.

## Run it

Requirements: Node.js 20 or newer. There are no third-party packages.

```bash
cd url-shortener
npm test
npm start
```

## Learn the flow first

Think of the application as three helpers:

1. **The service** is the shopkeeper. It checks the request and coordinates the work.
2. **The code generator** makes a short name such as `000001`.
3. **The repository** is the cupboard that stores and finds link cards.

Each saved **`ShortLink` card** contains the short code, original URL, creation and expiry times, enabled/disabled state, and visit statistics.

The service is responsible for use cases; the entity protects the data and its small rules. This separation means we can change how codes are generated or where links are stored without rewriting every use case.

## Requirements and deliberate scope

### Included

- Create a short link with a generated code or a custom alias.
- Accept only valid `http` and `https` destination URLs.
- Resolve a code to its destination.
- Count successful resolutions and remember the last visit time.
- Expire links at a specified time or disable them manually.
- Return statistics for a known code.

### Not included in this learning version

- HTTP routes, browser redirects, authentication, rate limiting, analytics pipelines, or a real database.
- Durable storage: the in-memory map is cleared when the process stops.
- Production-grade collision handling across multiple servers.

Calling out these boundaries is useful in an interview: the core design stays small, and scaling concerns can be discussed separately.

## Public API

The service is created with named dependencies so their purpose is clear. Use positional arguments for the simple shortening operation:

```js
const {
  InMemoryLinkRepository,
  SequentialCodeGenerator,
  UrlShortenerService,
} = require('./src');

const shortener = new UrlShortenerService({
  repository: new InMemoryLinkRepository(),
  codeGenerator: new SequentialCodeGenerator(),
  baseUrl: 'https://sho.rt',
});

const link = shortener.shorten('https://example.com/a-long-page', 'my-page');
const destination = shortener.resolve(link.code);
const stats = shortener.getStats(link.code);
shortener.disable(link.code);
```

| Method | Meaning | Result |
| --- | --- | --- |
| `shorten(originalUrl, customAlias, expiresAt)` | Validate a destination and save a link. `customAlias` and `expiresAt` are optional; pass `null` to skip an alias and set only the expiry. | A link response with `code`, `shortUrl`, timestamps, state, and visit count. |
| `resolve(code)` | Find an enabled, unexpired link and record a successful visit. | The original URL string. A controller can use it for an HTTP redirect. |
| `getStats(code)` | Read the link and its current counters. | A link response. It can still report a disabled or expired link. |
| `disable(code)` | Prevent future successful resolutions. | The updated link response. |

Example with an expiry and no custom alias:

```js
shortener.shorten('https://example.com', null, new Date('2030-01-01T00:00:00Z'));
```

The `expiresAt` time must be in the future. The boundary is inclusive: at the exact expiry time, the link is expired.

## UML class diagram

```mermaid
classDiagram
  class UrlShortenerService {
    -repository
    -codeGenerator
    -baseUrl
    -clock
    +shorten(originalUrl, customAlias, expiresAt) LinkResponse
    +resolve(code) string
    +getStats(code) LinkResponse
    +disable(code) LinkResponse
    -getLink(code) ShortLink
    -generateUnusedCode() string
    -validateUrl(url) string
  }

  class ShortLink {
    +code string
    +originalUrl string
    +createdAt Date
    +expiresAt Date
    +enabled boolean
    +clickCount number
    +lastVisitedAt Date
    +isExpired(now) boolean
    +recordVisit(at)
    +disable()
  }

  class LinkRepository {
    <<contract>>
    +save(link) ShortLink
    +findByCode(code) ShortLink
    +exists(code) boolean
  }

  class InMemoryLinkRepository {
    -linksByCode Map
    +save(link) ShortLink
    +findByCode(code) ShortLink
    +exists(code) boolean
  }

  class CodeGenerator {
    <<contract>>
    +generate() string
  }

  class SequentialCodeGenerator {
    -nextValue number
    +generate() string
  }

  class LinkResponse {
    <<value object>>
    +code string
    +shortUrl string
    +originalUrl string
    +createdAt Date
    +expiresAt Date
    +enabled boolean
    +clickCount number
    +lastVisitedAt Date
  }

  UrlShortenerService --> LinkRepository : saves and looks up
  UrlShortenerService --> CodeGenerator : requests generated codes
  UrlShortenerService ..> ShortLink : creates and updates
  InMemoryLinkRepository ..|> LinkRepository : implements
  InMemoryLinkRepository o-- "0..*" ShortLink : stores
  SequentialCodeGenerator ..|> CodeGenerator : implements
  UrlShortenerService ..> LinkResponse : returns
```

### Read the class diagram like a story

- **`UrlShortenerService` is the use-case coordinator.** It checks inputs, requests a code, creates a link, saves it, and applies expiry/disable/visit rules. It does not own the map or the code-generation algorithm.
- **`ShortLink` is one link's domain entity.** It contains the state for one code. `recordVisit` changes its visit count and last-visit time; `disable` changes its enabled state; `isExpired` answers the expiry rule.
- **`LinkRepository` is a contract, not a JavaScript class in this project.** It says what storage must be able to do. JavaScript uses the object's method shape (structural typing): any object with the needed methods can be injected.
- **`InMemoryLinkRepository` is the current storage implementation.** It uses a `Map`, keyed by code. A database-backed repository could satisfy the same contract later.
- **`CodeGenerator` is also a contract.** There is intentionally no empty parent class. The service only needs an object with `generate()`.
- **`SequentialCodeGenerator` is the learning implementation.** It produces Base62-looking codes in sequence. Sequential values are easy to inspect and test, but are predictable and should not be used as secure production identifiers.
- **`LinkResponse` is a value object returned by the service.** In this code it is a frozen plain object, not a separate class. It copies its dates so callers cannot mutate the entity's dates through the response.
- **`-->` means a dependency/association; `..>` means a temporary use; `o--` means the repository contains link records; `..|>` means an implementation of a contract.** The contract shapes are UML abstractions—the code does not declare TypeScript-style interfaces.
- **The service receives a clock function too.** That makes time deterministic in tests. It is left as a functional dependency rather than adding an unnecessary class to this small example.

## Sequence diagram: create a link

This shows the generated-code path. For a custom alias, the service validates the alias and checks whether it is already taken instead of asking the generator.

```mermaid
sequenceDiagram
  actor Client
  participant Service as UrlShortenerService
  participant Generator as SequentialCodeGenerator
  participant Repo as InMemoryLinkRepository
  participant Link as ShortLink

  Client->>Service: shorten(originalUrl)
  Service->>Service: validate http/https URL
  Service->>Generator: generate()
  Generator-->>Service: 000001
  Service->>Repo: exists(000001)
  Repo-->>Service: false
  Service->>Link: create(code, URL, createdAt, expiresAt)
  Service->>Repo: save(link)
  Repo-->>Service: saved link
  Service-->>Client: LinkResponse with shortUrl
```

If `exists(code)` is true, the service asks for another code, up to 10 attempts. If every attempt collides, it raises `CodeGenerationError` instead of returning a fake success. This check is helpful in the in-memory, single-process exercise; production storage must enforce uniqueness atomically.

## Sequence diagram: resolve a link

```mermaid
sequenceDiagram
  actor Browser
  participant Controller as Future HTTP Controller
  participant Service as UrlShortenerService
  participant Repo as InMemoryLinkRepository
  participant Link as ShortLink

  Browser->>Controller: GET /000001
  Controller->>Service: resolve("000001")
  Service->>Repo: findByCode("000001")
  Repo-->>Service: ShortLink
  Service->>Service: check enabled
  Service->>Link: isExpired(now)
  Link-->>Service: false
  Service->>Link: recordVisit(now)
  Service->>Repo: save(link)
  Service-->>Controller: originalUrl
  Controller-->>Browser: HTTP 302 Location: originalUrl
```

The `Controller` in this diagram is a future adapter, not code in the repository. In the actual implementation, `resolve` returns the destination string. A real HTTP controller should translate that into a `302` response. A missing, disabled, or expired link raises its matching domain error and does **not** increment the visit count.

## Important design rules

1. A code identifies at most one saved link.
2. A destination must parse as HTTP or HTTPS.
3. A custom alias must be 3–30 letters, digits, `_`, or `-`.
4. An expiry must be a valid future date when creating the link.
5. Disabled and expired links cannot be resolved.
6. Only a successful resolve increments `clickCount` and updates `lastVisitedAt`.
7. Storage and code generation are replaceable collaborators.

## Files and responsibilities

| File/folder | Responsibility |
| --- | --- |
| `src/domain/short-link.js` | Link entity and its state changes. |
| `src/domain/errors.js` | Named errors for invalid input and expected domain failures. |
| `src/repositories/in-memory-link-repository.js` | `Map`-backed link storage. |
| `src/strategies/code-generator.js` | Sequential Base62-style code generation. |
| `src/services/url-shortener-service.js` | Create, resolve, stats, disable, validation, and orchestration. |
| `src/index.js` | Public exports for the example. |
| `src/demo.js` | Runnable example. |
| `test/url-shortener.test.js` | Behavior tests for creation, collisions, validation, expiry, visits, and disable. |

## Patterns and why they fit

- **Repository pattern:** the service talks to `save`, `findByCode`, and `exists`, rather than knowing about `Map` or SQL. This makes storage replaceable.
- **Strategy pattern:** the service uses a `generate()` contract. Sequential generation is one strategy; a random generator can be another. There is no need to make an empty base class in JavaScript.
- **Dependency injection:** repository, generator, and clock are passed into the service. Tests can use controlled versions without changing service code.
- **Domain entity:** `ShortLink` owns link state and operations that change it.

Do not add a pattern just to name-drop it. Each one here solves a practical change or testing problem.

## Interview walkthrough

### 1. Clarify requirements

Ask whether links can expire, whether users can choose aliases, whether analytics are needed, and what traffic/durability is expected. For this exercise, we support aliases, expiry, disable, and basic counts.

### 2. State the main entity

`ShortLink` maps one unique `code` to one `originalUrl`, with lifecycle and statistics fields.

### 3. Draw the collaborators

Start with `UrlShortenerService`, `ShortLink`, a repository contract, and a code-generator contract. Show concrete in-memory/sequential implementations.

### 4. Implement the happy path

Validate destination → generate or validate alias → avoid a known collision → create entity → save → return a short URL response.

### 5. Implement resolution

Find code → report missing → reject disabled/expired → record visit → save → return destination. Mention that the HTTP adapter sends a redirect.

### 6. Cover failures and boundaries

Discuss invalid URLs, duplicate aliases, collisions, expiry boundary, persistence failure, and concurrent creation. Do not silently hide these errors.

### 7. Discuss scaling after the core design

Explain which implementation changes when moving from one process to a production service; avoid prematurely filling the interview with infrastructure.

## Complexity

With the current JavaScript `Map`, lookup, existence check, and save are **average `O(1)`**. Creating a generated code performs up to 10 existence checks, so it is `O(1)` with this fixed retry bound. A database's performance depends on indexes, network latency, and its transaction behavior.

## What changes in production?

1. **Durable storage:** replace the in-memory repository with a database table containing a unique index on `code`.
2. **Atomic uniqueness:** do not rely on `exists` followed by `save` across concurrent servers. Attempt an insert protected by the unique constraint; on a collision, generate another code and retry.
3. **Less predictable codes:** use cryptographically secure random bytes encoded in Base62, or a distributed ID service. Random codes reduce guessability but still require unique-index collision handling.
4. **Fast redirect reads:** add a cache for hot codes and invalidate/update it when a link is disabled or changed.
5. **Keep redirects fast:** send click events to a queue and aggregate asynchronously if exact synchronous counts are not required.
6. **Protect the service:** add rate limits, destination safety/malware checks, abuse reporting, ownership/authentication, and audit logs.
7. **Choose HTTP semantics:** a temporary `302`/`307` allows destination changes; a permanent `301`/`308` may be cached by browsers and intermediaries. Pick based on product behavior.
8. **Operational behavior:** define retention, backups, monitoring, and behavior when the database/cache is unavailable.

## What should you code in an interview?

You usually do **not** need to write an entire production application. First agree on scope, then implement the entity, repository contract/implementation, generator contract/implementation, and the two core service methods (`shorten` and `resolve`). Add `disable`/`getStats` if time or requirements call for them. State the production concerns and tradeoffs instead of coding a real distributed database, cache, queue, and HTTP service in the LLD round.

## Practice extensions

- Replace `SequentialCodeGenerator` with a secure random Base62 generator.
- Add `ownerId` and a repository method to list links by owner.
- Add an HTTP controller that calls `resolve(code)` and returns a `302 Location` header.
- Create a database-backed repository with an atomic unique constraint.
- Keep detailed click events separately from the link's aggregate counter.
