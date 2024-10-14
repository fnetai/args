# @fnet/args Developer Guide

## Overview

The `@fnet/args` library is designed to facilitate the parsing and validation of command-line arguments based on a JSON Schema. It uses dot notation to simplify argument structures, helping developers streamline their CLI applications. The library provides:

- Command-line argument parsing via a user-friendly API.
- Validation of arguments against a user-defined JSON Schema.
- YAML formatted schema display for documentation or help prompts.

## Installation

To use `@fnet/args`, you'll need to install it via npm or yarn:

```bash
npm install @fnet/args
```

or

```bash
yarn add @fnet/args
```

## Usage

To effectively use `@fnet/args`, you can follow the typical workflow of defining a JSON Schema, parsing arguments from the command line, and validating them against the schema.

```javascript
import parseArgs from '@fnet/args';

// Define your JSON Schema
const schema = {
  type: 'object',
  properties: {
    port: { type: 'number', default: 8080 },
    verbose: { type: 'boolean' }
  },
  required: ['port']
};

// Invoke the parser with schema
(async () => {
  const args = await parseArgs({
    schema,
  });

  if (args) {
    console.log("Parsed Arguments:", args);
  }
})();
```

This example will parse CLI arguments, validate them according to the provided schema, and output the parsed and validated arguments.

## Examples

Here are some practical use cases:

### Basic Parsing and Validation

```javascript
// CLI command: node cli.js --port 3000 --verbose

const schema = {
  type: 'object',
  properties: {
    port: { type: 'number', default: 8080 },
    verbose: { type: 'boolean' }
  }
};

const args = await parseArgs({ schema });

console.log(args); // { port: 3000, verbose: true }
```

### With Default Values and Initial Arguments

```javascript
const initialArgs = { host: 'localhost' };

const schema = {
  type: 'object',
  properties: {
    port: { type: 'number' },
    verbose: { type: 'boolean' },
    host: { type: 'string' }
  }
};

const args = await parseArgs({
  schema,
  initial: initialArgs
});

console.log(args); // { host: 'localhost', port: 8080, verbose: true }
```

### Error Handling on Validation Failure

```javascript
const schema = {
  type: 'object',
  properties: {
    port: { type: 'number', minimum: 1024, maximum: 65535 },
  },
  required: ['port']
};

const args = await parseArgs({
  schema,
  exitOnError: false
});

if (!args) {
  console.error("Invalid arguments provided.");
} else {
  console.log(args);
}
```

These examples exhibit how to incorporate `@fnet/args` into various scenarios, adapting to your specific CLI application needs. It facilitates robust argument management with minimal setup and overhead.