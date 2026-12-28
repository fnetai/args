# Developer Guide for @fnet/args

## Overview

`@fnet/args` turns one JSON Schema 2020-12 schema into command-line flags, curated `--help`
output (`--help=schema` prints the JSON Schema), and runtime validation powered by
`@fnet/schema`.

## Installation

```bash
bun add @fnet/args
```

## Usage

```javascript
import parseArgs from '@fnet/args';

const schema = {
  type: 'object',
  required: ['name', 'age'],
  properties: {
    name: { type: 'string', description: 'Person name' },
    age: { type: 'integer', minimum: 0, maximum: 150 },
  },
};

const args = await parseArgs({
  schema,
  packageCallback: async () => ({ name: 'greet', version: '1.0.0' }),
});
```

Pass `exitOnError: false` to receive `{ errors }` instead of exiting with status `1`.

## Examples

### Nested options and defaults

```javascript
const args = await parseArgs({
  schema: {
    type: 'object',
    properties: {
      server: {
        type: 'object',
        properties: {
          host: { type: 'string', default: '127.0.0.1' },
          port: { type: 'integer', default: 3000 },
        },
      },
    },
  },
  initial: { server: { port: 8080 } },
  argv: ['--server.host', '0.0.0.0'],
});
```

### Help and schema output

- `--help` or bare `-h` prints the formatted `Usage:`, `Input:`, and `Options:` menu (`-h localhost` remains an ordinary `-h` flag).
- `--help=schema` prints the JSON Schema.
- `-V` or `--version` prints the version from `packageCallback`.

### Raw flag parsing without a schema

```javascript
import { argsParser } from '@fnet/args';

const raw = argsParser(['--host', 'localhost', '--port', '3000']);
```

`argsParser(argv)` does not accept a second options argument in `0.2.0`; pass a JSON Schema to
the default export instead.
