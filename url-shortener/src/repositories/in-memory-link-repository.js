class InMemoryLinkRepository {
  constructor() {
    this.linksByCode = new Map();
  }

  save(link) {
    this.linksByCode.set(link.code, link);
    return link;
  }

  findByCode(code) {
    return this.linksByCode.get(code) || null;
  }

  exists(code) {
    return this.linksByCode.has(code);
  }
}

module.exports = { InMemoryLinkRepository };
