// What a flag becomes, told by the schema. Run: bun test test
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
// The built library, as it is published (fnode build first).
import parse, { parserOptions } from '../.workspace/dist/default/esm/index.js';

const BUILT_LIB = path.resolve(import.meta.dir, '../.workspace/dist/default/esm/index.js');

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

describe('validation error output stream and colors (fnetai/cli#265)', () => {
  const runSubprocess = (script, extraEnv = {}) => {
    const env = { ...process.env };
    delete env.NO_COLOR;
    delete env.FORCE_COLOR;
    delete env.NODE_DISABLE_COLORS;
    for (const [k, v] of Object.entries(extraEnv)) {
      if (v === undefined) delete env[k];
      else env[k] = v;
    }
    return spawnSync(process.execPath, ['-e', script], {
      env,
      encoding: 'utf8',
      timeout: 30_000,
    });
  };

  test('validation failure writes header and details to stderr, leaves stdout empty, exits 1, and omits ANSI when piped', () => {
    const script = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', required: ['port'], properties: { port: { type: 'integer' } } },
        argv: ['--port', 'abc'],
      });
    `;
    const res = runSubprocess(script);
    expect(res.status).toBe(1);
    expect(res.stdout).toBe('');
    expect(res.stderr).toContain('Validation Errors:');
    expect(res.stderr).toContain('instancePath: /port');
    expect(res.stderr).toContain('keyword: type');
    expect(res.stderr).toContain('message: must be integer');
    expect(res.stderr).not.toMatch(/\x1b\[/);
  }, 60_000);

  test('FORCE_COLOR=1 enables ANSI colors on stderr while FORCE_COLOR=0 and NO_COLOR=1 disable them', () => {
    const script = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { port: { type: 'integer' } } },
        argv: ['--port', 'abc'],
      });
    `;
    const forced = runSubprocess(script, { FORCE_COLOR: '1' });
    expect(forced.status).toBe(1);
    expect(forced.stdout).toBe('');
    expect(forced.stderr).toContain('Validation Errors:');
    expect(forced.stderr).toMatch(/\x1b\[33m/);

    const disabledForce = runSubprocess(script, { FORCE_COLOR: '0' });
    expect(disabledForce.status).toBe(1);
    expect(disabledForce.stdout).toBe('');
    expect(disabledForce.stderr).not.toMatch(/\x1b\[/);

    const noColor = runSubprocess(script, { NO_COLOR: '1' });
    expect(noColor.status).toBe(1);
    expect(noColor.stdout).toBe('');
    expect(noColor.stderr).not.toMatch(/\x1b\[/);
  }, 60_000);

  test('--help still writes usage and YAML schema to stdout with exit 0', () => {
    const script = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['--help'],
        packageCallback: async () => ({ name: 'demo', version: '1.0.0' }),
      });
    `;
    const res = runSubprocess(script);
    expect(res.status).toBe(0);
    expect(res.stderr).toBe('');
    expect(res.stdout).toContain('Usage: demo 1.0.0');
    expect(res.stdout).toContain('name:');
    expect(res.stdout).not.toMatch(/\x1b\[/);
  }, 60_000);
});
