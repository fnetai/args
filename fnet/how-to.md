# @fnet/args Developer Guide

## Overview

The `@fnet/args` library is a simple utility designed for parsing and validating command-line arguments using JSON Schema. It provides a straightforward way to ensure that the arguments passed to your command-line interface (CLI) adhere to specific validation rules. The library leverages JSON Schema validation features, including default values, complex property structures, and even conditional validations. This makes it particularly useful for developers needing to build robust and user-friendly CLI tools.

## Installation

To install the `@fnet/args` library, you can use npm or yarn. Simply execute one of the following commands in your project's root directory:

Using npm:
```bash
npm install @fnet/args
```

Using yarn:
```bash
yarn add @fnet/args
```

## Usage

To use the `@fnet/args` library, you need to pass an object containing your command-line arguments and a JSON Schema for validation. Here's a step-by-step example of how to integrate it into your application:

### Example

1. **Define the JSON Schema**: Prepare a JSON Schema that defines the structure, types, and constraints for your command-line arguments.

```javascript
const schema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, default: "User" },
    age: { type: "integer", minimum: 0 },
  },
  required: ["age"],
};
```

2. **Prepare the CLI arguments**: Typically, you would pass the process arguments from Node.js directly.

```javascript
const argv = process.argv.slice(2);
```

3. **Parse and validate arguments using @fnet/args**:
```javascript
import args from '@fnet/args';

const options = {
  schema,
  description: "Example CLI utility",
};

async function run() {
  const result = await args({ options, argv });

  if (result.errors) {
    console.error("Errors:", result.errors);
  } else {
    console.log("Valid arguments:", result);
  }
}

run();
```

This example demonstrates the setup of a basic CLI utility that validates two command-line arguments, `name` and `age`, with constraints defined in the schema.

### Help Menu

The library also automatically generates a help menu from your schema description. To access it, include the `--help` or `-h` flag when running the CLI tool.

## Acknowledgement

The library utilizes [Ajv](https://ajv.js.org/), a powerful JSON Schema validation tool, to ensure the correctness of the command-line arguments against the defined schema.