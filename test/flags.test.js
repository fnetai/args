// What a flag becomes, told by the schema. Run: bun test test
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
// The built library, as it is published (fnode build first).
import parse, { argsParser, parserOptions } from '../.workspace/bun/dist/default/esm/index.js';

const BUILT_PKG = path.resolve(import.meta.dir, '../.workspace/bun/package.json');
const BUILT_LIB = path.resolve(import.meta.dir, '../.workspace/bun/dist/default/esm/index.js');
const BUILT_CJS = path.resolve(import.meta.dir, '../.workspace/bun/dist/default/cjs/index.cjs');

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

  test('validation failure writes one-line faults to stderr, leaves stdout empty, exits 1, and omits ANSI', () => {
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
    expect(res.stderr.trim()).toBe('--port: must be an integer');
    expect(res.stderr).not.toMatch(/\x1b\[/);
  }, 60_000);

  test('uncovered keywords fail with schema message naming keyword and path and exit 1', () => {
    const script = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { a: { type: 'object', unevaluatedProperties: false } } },
        argv: ['--a.x', '1'],
      });
    `;
    const res = runSubprocess(script);
    expect(res.status).toBe(1);
    expect(res.stdout).toBe('');
    expect(res.stderr.trim()).toBe('schema: keyword "unevaluatedProperties" is not supported (#/properties/a/unevaluatedProperties)');
  }, 60_000);

  test('--json, --cli-mode, --cli-error-format, and -h <value> stay ordinary flags; bare -h prints help', async () => {
    expect(await parse({ schema, argv: ['--json'], exitOnError: false })).toEqual({ system: true, json: true });
    expect(await parse({ schema, argv: ['--json', '{"n":1}'], exitOnError: false })).toEqual({ system: true, json: '{"n":1}' });
    expect(await parse({ schema, argv: ['--cli-mode', 'call'], exitOnError: false })).toEqual({ system: true, 'cli-mode': 'call', cliMode: 'call' });
    expect(await parse({ schema, argv: ['--cli-error-format', 'json'], exitOnError: false })).toEqual({ system: true, 'cli-error-format': 'json', cliErrorFormat: 'json' });
    expect(await parse({ schema, argv: ['-h', 'localhost'], exitOnError: false })).toEqual({ system: true, h: 'localhost' });

    const helpRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['-h'],
        packageCallback: async () => ({ name: 'demo', version: '1.0.0' }),
      });
    `);
    expect(helpRes.status).toBe(0);
    expect(helpRes.stdout).toContain('demo 1.0.0');
    expect(helpRes.stdout).not.toContain('--json');

    const readerRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' }, verbose: { type: 'boolean' } } },
        argv: ['--name'],
      });
    `);
    expect(readerRes.status).toBe(1);
    expect(readerRes.stderr.trim()).toBe('--name: needs a value');

    const boolRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { verbose: { type: 'boolean' } } },
        argv: ['--verbose', 'yes'],
      });
    `);
    expect(boolRes.status).toBe(1);
    expect(boolRes.stderr.trim()).toBe('--verbose: must be true or false');

    const negRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { verbose: { type: 'boolean' } } },
        argv: ['--no-verbose=false'],
      });
    `);
    expect(negRes.status).toBe(1);
    expect(negRes.stderr.trim()).toBe('--no-verbose: takes no value');

    const protoRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['--__proto__.polluted', '1'],
      });
    `);
    expect(protoRes.status).toBe(1);
    expect(protoRes.stderr.trim()).toBe('--__proto__.polluted: is not allowed as a name');

    const repRes = runSubprocess(`
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['--name', 'a', '--name', 'b'],
      });
    `);
    expect(repRes.status).toBe(1);
    expect(repRes.stderr.trim()).toBe('--name: takes one value, but was given more than once');
  }, 60_000);

  test('--help writes curated layout and --help=schema writes JSON schema with exit 0', () => {
    const helpScript = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string', description: 'Person name' } } },
        argv: ['--help'],
        packageCallback: async () => ({ name: 'demo', version: '1.0.0', description: 'Demo CLI' }),
      });
    `;
    const res = runSubprocess(helpScript);
    expect(res.status).toBe(0);
    expect(res.stderr).toBe('');
    expect(res.stdout).toContain('demo 1.0.0');
    expect(res.stdout).toContain('Usage:');
    expect(res.stdout).toContain('Input:');
    expect(res.stdout).toContain('--name <string>');
    expect(res.stdout).toContain('--help=schema');
    expect(res.stdout).not.toMatch(/\x1b\[/);

    const schemaScript = `
      import parse from ${JSON.stringify(BUILT_LIB)};
      await parse({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['--help=schema'],
      });
    `;
    const schemaRes = runSubprocess(schemaScript);
    expect(schemaRes.status).toBe(0);
    expect(JSON.parse(schemaRes.stdout)).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
  }, 60_000);

  test('argsParser(argv) parses raw flags, throws on a second options arg, and package exports both ESM & CJS', () => {
    const pkg = JSON.parse(fs.readFileSync(BUILT_PKG, 'utf8'));
    expect(pkg.exports?.['.']?.import).toBe('./dist/default/esm/index.js');
    expect(pkg.exports?.['.']?.require).toBe('./dist/default/cjs/index.cjs');

    expect(argsParser(['--a', '1', 'pos'])).toEqual({ _: ['pos'], a: 1 });
    expect(() => argsParser(['--a', '1'], { boolean: ['a'] })).toThrow(/does not accept a second options argument/);

    const cjsRes = runSubprocess(`
      const { createRequire } = await import('node:module');
      const require = createRequire(import.meta.url);
      const args = require(${JSON.stringify(BUILT_CJS)});
      const out = await args.default({
        schema: { type: 'object', properties: { name: { type: 'string' } } },
        argv: ['--name', 'Ada'],
        exitOnError: false,
      });
      console.log(JSON.stringify(out));
    `);
    expect(cjsRes.status).toBe(0);
    expect(JSON.parse(cjsRes.stdout)).toEqual({ name: 'Ada' });
  }, 60_000);

  test('custom validate hook receives parsed input and formats its errors with lines', async () => {
    const fn = (v) => {
      if (v.name === 'Ada') return true;
      fn.errors = [{ instancePath: '/name', schemaPath: '#/custom', keyword: 'const', params: { allowedValue: 'Ada' }, message: 'must be Ada' }];
      return false;
    };
    expect(await parse({ schema, argv: ['--name', 'Ada'], validate: fn, exitOnError: false })).toEqual({ name: 'Ada' });
    const bad = await parse({ schema, argv: ['--name', 'Bob'], validate: fn, exitOnError: false });
    expect(bad.errors?.length).toBe(1);
  });
});

describe('object JSON string flags and single-value array flags (fnetai/cli#272)', () => {
  const objArrSchema = {
    type: 'object',
    properties: {
      opts: {
        type: 'object',
        properties: {
          a: { type: 'number' },
          b: { type: 'number' },
          nested: { type: 'object', properties: { flag: { type: 'boolean' } } },
        },
      },
      tags: { type: 'array', items: { type: 'string' } },
      nums: { type: 'array', items: { type: 'integer' } },
      objs: { type: 'array', items: { type: 'object' } },
      nullableObj: { type: ['object', 'null'] },
    },
  };

  test('object flag given as JSON string parses and deep-merges over initial (no char-by-char merge)', async () => {
    const initial = { opts: { a: 1, b: 2, nested: { flag: true } } };
    const res = await parse({
      schema: objArrSchema,
      initial,
      argv: ['--opts', '{"a":5}'],
      exitOnError: false,
    });
    expect(res).toEqual({ opts: { a: 5, b: 2, nested: { flag: true } } });
    // Caller initial object is not mutated
    expect(initial).toEqual({ opts: { a: 1, b: 2, nested: { flag: true } } });

    // Freeform type: object (without properties) and local $ref also parse & deep-merge
    const refSchema = {
      type: 'object',
      $defs: {
        FreeObj: { type: 'object' },
      },
      properties: {
        free: { type: 'object' },
        viaRef: { $ref: '#/$defs/FreeObj' },
      },
    };
    expect(
      await parse({
        schema: refSchema,
        initial: { free: { a: 1, b: 2 }, viaRef: { x: 1, y: 2 } },
        argv: ['--free', '{"a":5}', '--viaRef', '{"x":9}'],
        exitOnError: false,
      })
    ).toEqual({ free: { a: 5, b: 2 }, viaRef: { x: 9, y: 2 } });
  });

  test('object flag given as JSON string works without initial and for nested object properties', async () => {
    const standalone = await parse({
      schema: objArrSchema,
      argv: ['--opts', '{"a":5}'],
      exitOnError: false,
    });
    expect(standalone).toEqual({ opts: { a: 5 } });

    const nested = await parse({
      schema: objArrSchema,
      initial: { opts: { a: 1, nested: { flag: false } } },
      argv: ['--opts.nested', '{"flag":true}'],
      exitOnError: false,
    });
    expect(nested).toEqual({ opts: { a: 1, nested: { flag: true } } });

    const nullable = await parse({
      schema: objArrSchema,
      argv: ['--nullableObj', 'null'],
      exitOnError: false,
    });
    expect(nullable).toEqual({ nullableObj: null });
  });

  test('invalid JSON or non-object JSON on object flag produces a validation type error (even with initial)', async () => {
    const badWithInitial = await parse({
      schema: objArrSchema,
      initial: { opts: { a: 1, b: 2 } },
      argv: ['--opts', '{not-json'],
      exitOnError: false,
    });
    expect(badWithInitial.errors?.length).toBeGreaterThan(0);
    expect(badWithInitial.errors[0].instancePath).toBe('/opts');
    expect(badWithInitial.errors[0].keyword).toBe('type');

    const badNoInitial = await parse({
      schema: objArrSchema,
      argv: ['--opts', '{not-json'],
      exitOnError: false,
    });
    expect(badNoInitial.errors?.length).toBeGreaterThan(0);
    expect(badNoInitial.errors[0].keyword).toBe('type');

    const arrAsObj = await parse({
      schema: objArrSchema,
      initial: { opts: { a: 1 } },
      argv: ['--opts', '[1,2]'],
      exitOnError: false,
    });
    expect(arrAsObj.errors?.length).toBeGreaterThan(0);
    expect(arrAsObj.errors[0].keyword).toBe('type');
  });

  test('strips __proto__/constructor/prototype keys from JSON object flags', async () => {
    const res = await parse({
      schema: objArrSchema,
      initial: { opts: { b: 2 } },
      argv: ['--opts', '{"__proto__":{"polluted":true},"a":5}'],
      exitOnError: false,
    });
    expect(res).toEqual({ opts: { a: 5, b: 2 } });
    expect(({}).polluted).toBeUndefined();
  });

  test('single-value array flag wraps as 1-element array, keeps string digits, and parses JSON array strings', async () => {
    expect(await parse({ schema: objArrSchema, argv: ['--tags', 'x'], exitOnError: false })).toEqual({ tags: ['x'] });
    expect(await parse({ schema: objArrSchema, argv: ['--tags', '007'], exitOnError: false })).toEqual({ tags: ['007'] });
    expect(await parse({ schema: objArrSchema, argv: ['--tags', 'x', '--tags', 'y'], exitOnError: false })).toEqual({ tags: ['x', 'y'] });
    expect(await parse({ schema: objArrSchema, argv: ['--tags', '["x","y"]'], exitOnError: false })).toEqual({ tags: ['x', 'y'] });
    // Leading space before '[' stays a literal string (matches Rust raw.starts_with('['))
    expect(await parse({ schema: objArrSchema, argv: ['--tags', ' ["x","y"]'], exitOnError: false })).toEqual({ tags: [' ["x","y"]'] });
    expect(await parse({ schema: objArrSchema, argv: ['--tags', 'a', '--tags', ' ["b","c"]'], exitOnError: false })).toEqual({ tags: ['a', ' ["b","c"]'] });
    expect(await parse({ schema: objArrSchema, argv: ['--nums', '42'], exitOnError: false })).toEqual({ nums: [42] });
    expect(await parse({ schema: objArrSchema, argv: ['--objs', '{"k":1}'], exitOnError: false })).toEqual({ objs: [{ k: 1 }] });

    const badArr = await parse({ schema: objArrSchema, argv: ['--tags', '[bad'], exitOnError: false });
    expect(badArr.errors?.length).toBeGreaterThan(0);
    expect(badArr.errors[0].keyword).toBe('type');
  });
});
