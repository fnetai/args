// What a flag becomes, told by the schema. Run: bun test test
import { describe, expect, test } from 'bun:test';
// The built library, as it is published (fnode build first).
import parse, { parserOptions } from '../.workspace/dist/default/esm/index.js';

const schema = {
  type: 'object',
  properties: {
    system: { type: 'boolean', default: true },
    verbose: { type: ['boolean', 'null'] },
    name: { type: 'string' },
    port: { type: 'integer' },
    code: { type: 'string' },
    any: { type: ['string', 'number'] },
    server: { type: 'object', properties: { secure: { type: 'boolean' }, host: { type: 'string' } } }
  }
};

const run = (argv) => parse({ schema, argv, exitOnError: false });

describe('booleans', () => {
  test('every way of writing a boolean', async () => {
    expect((await run(['--system', 'false'])).system).toBe(false);
    expect((await run(['--system=false'])).system).toBe(false);
    expect((await run(['--no-system'])).system).toBe(false);
    expect((await run(['--system'])).system).toBe(true);
    expect((await run(['--system', 'true'])).system).toBe(true);
    expect((await run(['--verbose', 'false'])).verbose).toBe(false);
  });

  test('a flag left out keeps the default of the schema', async () => {
    expect((await run([])).system).toBe(true);
  });

  test('nested, with dots', async () => {
    expect((await run(['--server.secure', 'false'])).server.secure).toBe(false);
  });
});

describe('text', () => {
  test('digits stay text for a string property', async () => {
    expect((await run(['--code', '8080'])).code).toBe('8080');
    expect((await run(['--server.host', '127'])).server.host).toBe('127');
  });

  test('a number property still gets a number', async () => {
    expect((await run(['--port', '8080'])).port).toBe(8080);
  });

  test('a property that allows several kinds is read as before', async () => {
    expect((await run(['--any', '42'])).any).toBe(42);
  });
});

test('parserOptions names booleans and strings, with dots', () => {
  expect(parserOptions(schema)).toEqual({
    boolean: ['system', 'verbose', 'server.secure'],
    string: ['name', 'code', 'server.host'],
    configuration: { 'boolean-negation': true }
  });
});

test('a value the schema refuses is still refused', async () => {
  const result = await parse({ schema: { type: 'object', properties: { port: { type: 'integer' } } }, argv: ['--port', 'abc'], exitOnError: false });
  expect(result.errors?.length).toBeGreaterThan(0);
});
