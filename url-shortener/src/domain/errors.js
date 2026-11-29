class ShortenerError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

class ValidationError extends ShortenerError {}
class ShortCodeNotFoundError extends ShortenerError {}
class ShortCodeTakenError extends ShortenerError {}
class LinkExpiredError extends ShortenerError {}
class LinkDisabledError extends ShortenerError {}
class CodeGenerationError extends ShortenerError {}

module.exports = {
  CodeGenerationError,
  ShortenerError,
  ValidationError,
  ShortCodeNotFoundError,
  ShortCodeTakenError,
  LinkExpiredError,
  LinkDisabledError,
};
