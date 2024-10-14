# Developer Guide for @fnet/args

## Overview

The `@fnet/args` library is designed to simplify command-line argument parsing for JavaScript applications. Its primary functionality is parsing and validating command-line arguments using JSON Schema, supporting features like dot notation and default value handling. Developers can integrate `@fnet/args` into their apps to streamline argument parsing and validation, leveraging schemas to ensure data integrity.

## Installation

To install `@fnet/args`, you can use either npm or yarn:

### Using npm

```bash
npm install @fnet/args
```

### Using yarn

```bash
yarn add @fnet/args
```

## Usage

The `@fnet/args` library is straightforward to use. Here's a step-by-step guide to parse and validate command-line arguments:

1. Define a JSON Schema that describes the expected structure of your command-line arguments.
2. Use the library to parse and validate these arguments.

### Example

```javascript
import args from '@fnet/args';

const schema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    age: { type: 'number' },
    verbose: { type: 'boolean', default: false }
  },
  required: ['name']
};

async function main() {
  try {
    const parsedArgs = await args({
      schema: schema,
      argv: process.argv.slice(2), // Provide process arguments manually if needed
      exitOnError: true  // Option to exit process on validation failure
    });

    console.log('Parsed Arguments:', parsedArgs);
  } catch (error) {
    console.error('Error parsing arguments:', error);
  }
}

main();
```

## Examples

### Basic Parsing

The following example shows how to parse basic arguments:

```bash
node your_script.js --name John --age 25
```

This would result in:

```json
{
  "name": "John",
  "age": 25,
  "verbose": false
}
```

### Setting Default Values

By defining defaults in your JSON Schema, you can ensure that your code handles missing arguments gracefully:

```javascript
const schema = {
  type: 'object',
  properties: {
    verbose: { type: 'boolean', default: false }
  }
};
```

If `--verbose` is not provided, it defaults to `false`.

### Custom Help Command

The library supports automatic help generation based on the schema. Add a `--help` flag to your command line to see a schema description converted to YAML format:

```bash
node your_script.js --help
```

### Version Command

To automatically display the application version with the `--version` flag:

```bash
node your_script.js --version
```

## Acknowledgement

This library utilizes JSON Schema for defining and validating the structure of command-line arguments. The functionality for argument parsing relies on established patterns for command-line interfaces, aiming to enhance ease of use and reliability.