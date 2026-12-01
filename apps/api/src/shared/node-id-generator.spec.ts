import { nodeIdGenerator } from './node-id-generator';

describe('nodeIdGenerator', () => {
  it('gives a new UUID v4 each time', () => {
    const ids = Array.from({ length: 100 }, () => nodeIdGenerator.newId());
    for (const id of ids)
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    expect(new Set(ids).size).toBe(100);
  });
});
