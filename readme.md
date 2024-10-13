# @fnet/args

This project is a command-line interface (CLI) utility designed to help users parse and validate command-line arguments based on a JSON Schema. This tool is useful for ensuring that the input provided to your CLI applications conforms to specified guidelines, thereby reducing errors and improving user interaction efficiency.

## How It Works

The utility operates by accepting a JSON Schema and a list of command-line arguments. It parses the arguments using dot notation support and checks them against the provided schema. If requested, it can also display a help menu in YAML format for users to understand the expected input structure.

## Key Features

- **JSON Schema Validation**: Validates command-line arguments against a user-defined JSON Schema.
- **Dot Notation Support**: Allows parsing of nested argument structures using dot notation.
- **Help Menu**: Provides a YAML-formatted help menu, showing the expected argument structure.
- **Customizable Behavior**: Offers an option to exit the process automatically upon validation failure.

## Conclusion

@fnet/args provides a straightforward solution for command-line argument validation and parsing. It is a practical choice for developers who need to ensure that their input follows a predefined schema, making it easier to manage and debug CLI applications.