# Developer Guide for @fnet/args

## Overview

The `@fnet/args` library is designed to simplify the process of parsing and validating command-line arguments in JavaScript applications. With support for JSON Schema validation and dot notation, this library helps ensure that command-line inputs are well-formed and conform to expected formats. Users can also enjoy the convenience of a built-in help menu that displays schema details in YAML format.

## Installation

To use `@fnet/args` in your project, install it via npm or yarn:

```bash
npm install @fnet/args
```

or

```bash
yarn add @fnet/args
```

## Usage

Here is a basic example of how to use `@fnet/args` to parse and validate command-line arguments:

```javascript
import args from '@fnet/args';

const schema = {
  type: 'object',
  properties: {
    username: { type: 'string' },
    email: { type: 'string', format: 'email' },
    age: { type: 'integer', minimum: 0 }
  },
  required: ['username', 'email'],
  additionalProperties: false
};

args({
  schema,
  argv: ['--username', 'john_doe', '--email', 'john@example.com', '--age', '30']
}).then(parsedArgs => {
  if (parsedArgs.errors) {
    console.error('Error parsing arguments:', parsedArgs.errors);
  } else {
    console.log('Parsed arguments:', parsedArgs);
  }
});
```

## Examples

### Basic Argument Parsing and Validation

```javascript
const schema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    debug: { type: 'boolean' }
  },
  required: ['name']
};

args({
  schema
}).then(parsedArgs => {
  if (!parsedArgs) return;
  console.log(`Hello, ${parsedArgs.name}`);
  if (parsedArgs.debug) {
    console.log('Debug mode is on');
  }
});
```

## Acknowledgement

The `@fnet/args` library utilizes the `ajv` library for JSON Schema validation, ensuring robust and reliable argument checking.