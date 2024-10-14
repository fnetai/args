# @fnet/args

## Introduction

`@fnet/args` is a command-line utility designed to parse and validate command-line arguments using a JSON Schema. This tool simplifies the process of managing command-line inputs by providing a structured and reliable way to handle user inputs in applications. It uses the `minimist` library to parse command-line arguments and integrates JSON Schema for validation, ensuring your inputs are well-organized and adhere to expected formats.

## How It Works

The utility operates by accepting command-line arguments and a JSON Schema that defines the expected structure and types of these arguments. It parses the provided arguments and validates them against the schema. If valid, it returns a structured object ready for use in your application. Otherwise, it provides detailed error messages to help you correct the input. The utility also offers features such as displaying the schema in YAML format for help purposes and retrieving version information from the project's `package.json`.

## Key Features

- **Command-Line Argument Parsing**: Utilizes `minimist` to effectively parse command-line inputs.
- **JSON Schema Validation**: Validates parsed arguments against a user-defined JSON Schema to ensure compliance with expected input formats.
- **Schema Display**: Converts and displays the JSON Schema as a YAML-formatted help message for user reference.
- **Version Info Display**: Fetches and displays the application version from the `package.json` file.
- **Merge Capabilities**: Supports merging initial arguments with those parsed from the command line to provide a comprehensive configuration object.

## Conclusion

In essence, `@fnet/args` is a functional tool aimed at streamlining the handling of command-line arguments in applications, offering validations and utilities that ease development efforts without over-promising capabilities. It focuses squarely on parsing, validating, and presenting arguments in a structured manner, making it a reliable choice for developers needing to enforce strict input requirements.