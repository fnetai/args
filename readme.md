# @fnet/args

## Introduction

@fnet/args is a command-line interface (CLI) utility designed to assist in parsing and validating command-line arguments. It leverages the capabilities of JSON Schema for validation, providing a robust method to ensure the correctness of user inputs. This tool is ideal for developers who need a straightforward way to manage command-line arguments and ensure they adhere to expected schemas.

## How It Works

@fnet/args operates by receiving an array of command-line arguments, a JSON Schema for validation, and optional configurations like initial arguments or a package callback. The utility parses these arguments using the minimist library and then validates them against the provided schema, ensuring they are correctly formatted and contain the required data types and structures.

## Key Features

- **Argument Parsing:** Uses the `minimist` library to parse command-line arguments, handling various input formats including flags and key-value pairs.
- **JSON Schema Validation:** Validates the parsed arguments against a JSON Schema, leveraging the AJV library for dynamic schema compilation and validation.
- **Dot Notation Support:** Allows the use of dot notation for nested parameter specification, making it easier to define complex configuration structures.
- **Schema Display in YAML:** Converts and displays the JSON Schema in a readable YAML format with highlighted keys and values for easy understanding of expected arguments.
- **Extensibility:** Offers options to provide initial arguments and callbacks for package information, supporting flexible integration into various CLI tools.

## Conclusion

In essence, @fnet/args provides a reliable and efficient solution for parsing and validating command-line inputs, ensuring they meet expected schema requirements. It automates error checking in CLI applications, reducing potential bugs or unexpected behavior from user inputs.