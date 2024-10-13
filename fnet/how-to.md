# @fnet/args Developer Guide

## Overview
The `@fnet/args` library is designed to aid developers in parsing and validating command-line arguments using JSON Schemas. The primary focus of the library is to streamline the validation process and allow easy handling of command-line inputs, particularly supporting dot notation. This tool is beneficial for developers looking to ensure that provided command-line arguments conform to a predefined structure, enhancing robustness and reducing potential errors in command-line utility applications.

## Installation
To install the `@fnet/args` library, you can use either npm or yarn:

```bash
npm install @fnet/args
```

or

```bash
yarn add @fnet/args
```

## Usage
The library provides a single main function for parsing and validating command-line arguments. The following is an example of how you might use the library in a typical Node.js application:

```javascript
import validateArgs from '@fnet/args';

// Define your JSON schema
const schema = {
  type: "object",
  properties: {
    name: { type: "string" },
    email: { type: "string", format: "email" }
  },
  required: ["name", "email"]
};

// Call the validation function with your schema
const parsedArgs = await validateArgs({ schema });

if (parsedArgs) {
  console.log("Parsed arguments:", parsedArgs);
} else {
  console.log("Argument validation failed.");
}
```

This example demonstrates parsing and validating command-line arguments based on a JSON Schema. The library will automatically handle the validity of provided arguments and return the parsed object if successful. If validation fails, an error will be displayed, optionally exiting the process based on the `exitOnError` parameter.

## Examples

### Example 1: Validate Basic Arguments

```javascript
import validateArgs from '@fnet/args';

const schema = {
  type: "object",
  properties: {
    port: { type: "number" },
    debug: { type: "boolean" }
  },
  required: ["port"]
};

const args = ["--port", "3000", "--debug"];
const parsed = await validateArgs({ schema, argv: args });

console.log(parsed);  // Output: { port: 3000, debug: true }
```

### Example 2: Using Help Option

```javascript
import validateArgs from '@fnet/args';

const schema = {
  type: "object",
  properties: {
    username: { type: "string" },
    password: { type: "string" }
  },
  required: ["username"]
};

const args = ["--help"];
await validateArgs({ schema, argv: args });
// Outputs the schema in a readable YAML format highlighting expected arguments
```

## Acknowledgement
The `@fnet/args` library utilizes various packages such as `minimist` for argument parsing, `ajv` for JSON Schema validation, and `@fnet/yaml` for schema display in YAML format. Special thanks to contributors who developed these essential components.