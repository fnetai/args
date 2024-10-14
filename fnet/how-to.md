# Developer Guide for @fnet/args

## Overview

The `@fnet/args` library is designed to parse and validate command-line arguments in JavaScript applications using JSON Schema. It simplifies handling command-line inputs and ensures that they meet the specified requirements through seamless integration with schemas. Key features include parsing arguments, validating them against defined schemas, merging initial settings, and automatic conversion of schemas to a readable format.

## Installation

To install `@fnet/args`, use either npm or yarn:

```bash
npm install @fnet/args
```

or

```bash
yarn add @fnet/args
```

## Usage

### Parsing and Validating Command-Line Arguments

To use `@fnet/args`, provide a JSON Schema for validation, and the library will parse the command-line arguments provided to your application. You can also merge initial arguments or provide custom validation functions.

```javascript
import parseArgs from '@fnet/args';

// Define a JSON Schema for validation
const schema = {
  type: 'object',
  properties: {
    port: { type: 'number' },
    host: { type: 'string' }
  },
  required: ['port']
};

// Parse and validate command-line arguments
const args = parseArgs({
  schema,
  exitOnError: true // Exit the process if validation fails
});

// Use args.host and args.port safely, as they are validated
console.log(`Server running at http://${args.host}:${args.port}`);
```

### Displaying Help or Version Information

You can also add functionality to display help or version information:

```javascript
const args = parseArgs({
  schema,
  packageCallback: async () => {
    return {
      name: 'YourAppName',
      version: '1.0.0'
    };
  }
});

// Now, `--help` or `--version` commands will display respective information
```

## Examples

### Basic Example

```javascript
// Assuming CLI input: node script.js --port 8080 --host localhost

const schema = {
  type: 'object',
  properties: {
    port: { type: 'number' },
    host: { type: 'string' }
  }
};

const parsed = parseArgs({ schema });
console.log(parsed.port); // 8080
console.log(parsed.host); // 'localhost'
```

### Initial Arguments

```javascript
const defaultArgs = { host: '127.0.0.1' };
const schema = {
  type: 'object',
  properties: {
    port: { type: 'number' },
    host: { type: 'string' }
  }
};

const args = parseArgs({
  schema,
  initial: defaultArgs
});

console.log(args.host); // If `--host` is not provided, defaults to '127.0.0.1'
```

### Using a Custom Validation Function

```javascript
import Ajv from 'ajv';

const ajv = new Ajv();
const customValidate = ajv.compile(schema);

const args = parseArgs({
  schema,
  validate: customValidate
});
```

## Acknowledgement

This library relies on `minimist` for argument parsing and `ajv` for JSON Schema validation (dynamically imported if needed). These dependencies ensure robust parsing and validation capabilities out of the box.