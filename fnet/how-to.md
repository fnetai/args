# Developer Guide for @fnet/args

## Overview

The `@fnet/args` library is a command-line utility designed to simplify the process of parsing and validating command-line arguments against a JSON Schema. Its core functionality includes:

- Parsing command-line arguments using dot notation.
- Validating arguments according to a provided JSON Schema.
- Providing helpful error messages for invalid arguments.
- Displaying usage information in YAML format upon request.

This tool is particularly useful for Node.js developers who need to handle complex command-line inputs in a structured and validated manner.

## Installation

To add `@fnet/args` to your project, you can use either npm or yarn:

```bash
npm install @fnet/args
```

or

```bash
yarn add @fnet/args
```

## Usage

Here's a basic setup to get you started with using `@fnet/args` in your Node.js project:

```javascript
import parseArgs from '@fnet/args';

const schema = {
  type: "object",
  properties: {
    name: { type: "string" },
    age: { type: "number" }
  },
  required: ["name", "age"]
};

async function main() {
  const args = await parseArgs({ schema });

  if (args.errors) {
    console.error("Argument validation failed:", args.errors);
  } else {
    console.log("Parsed arguments:", args);
  }
}

main();
```

## Examples

Here are a few practical examples demonstrating the core functionality of `@fnet/args`.

### Example 1: Basic Argument Parsing

This example shows how to parse a simple set of command-line arguments typical in Node.js applications.

```javascript
const schema = {
  type: "object",
  properties: {
    input: { type: "string" },
    output: { type: "string" }
  },
  required: ["input", "output"]
};

parseArgs({ schema })
  .then(args => {
    console.log("Input File:", args.input);
    console.log("Output File:", args.output);
  });
```

### Example 2: Displaying Help Information

Enable users to access help information when the `--help` flag is used.

```javascript
const schema = {
  type: "object",
  properties: {
    help: { type: "boolean" },
  },
  required: []
};

parseArgs({ schema })
  .then(args => {
    if (args.help) {
      console.log("Usage: node your-script.js --input <file> --output <file>");
    }
  });
```

### Example 3: Initial Argument Values and Merging

This shows how to merge command-line arguments with initial values.

```javascript
const initialArgs = {
  input: "default_input.txt"
};

const schema = {
  type: "object",
  properties: {
    input: { type: "string" },
    output: { type: "string" }
  },
  required: ["output"]
};

parseArgs({ schema, initial: initialArgs })
  .then(args => {
    console.log("Merged Input File:", args.input); // Uses provided or default input
    console.log("Output File:", args.output);
  });
```

## Acknowledgement

We acknowledge the usage of libraries like `minimist` for argument parsing and `ajv` for JSON Schema validation, which help in enhancing the capabilities of `@fnet/args`.