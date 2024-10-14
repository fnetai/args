# @fnet/args

## Introduction

@fnet/args is a command-line interface (CLI) utility designed to simplify and enhance the process of parsing and validating command-line arguments. Built around the power of JSON Schema, this tool helps ensure that your CLI inputs are correct and consistent with your expectations. It is particularly useful for projects that require strict input validation and default value assignment.

## How It Works

The tool takes advantage of JSON Schema to validate arguments passed via the command line. The validation process automatically checks the conformity of input arguments to the schema, ensuring that only valid inputs are processed. It uses `minimist` to parse the arguments and `ajv` for validation purposes, which provides error reporting and schema-based defaults.

## Key Features

- **Argument Parsing:** Utilizes `minimist` library to parse command-line arguments, including support for dot notation.
- **JSON Schema Validation:** Employs `ajv` to validate input arguments against a provided JSON Schema, applying default values as specified.
- **Error Reporting:** Provides detailed error reporting for validation failures, presented in a readable YAML format.
- **Customizable Behavior:** Allows configuration of validation behaviors such as exiting on error.

## Conclusion

@fnet/args serves as a practical utility for developers needing reliable argument parsing and validation in their CLI applications. By leveraging JSON Schema, it ensures that command-line inputs meet specifications, saving time and reducing errors in argument handling.