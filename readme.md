# @fnet/args

@fnet/args is a simple command-line utility designed to help users parse and validate command-line arguments against a specified JSON Schema. It is particularly useful for ensuring that user inputs meet predefined criteria before a program processes them. By utilizing this utility, users can handle complex command-line argument structures efficiently, including dot notation support for nested properties.

## How It Works

The utility operates by first parsing the command-line arguments using a library called 'minimist'. It then validates these arguments against a JSON Schema using the 'Ajv' library, which checks if the inputted data adheres to provided rules and constraints. If the arguments are valid, the utility returns these organized inputs; otherwise, it reports back validation errors. Additionally, a built-in help function provides users with easy access to a command line guide based on the JSON Schema.

## Key Features

- **JSON Schema Validation**: Validates command-line arguments against user-defined schemas to ensure compliance with expected formats.
- **Support for Dot Notation**: Handles complex, nested command-line arguments through structured notation.
- **Automated Help Menu**: Generates a help message based on the schema, helping users understand acceptable inputs easily.
- **Default Value Handling**: Utilizes default values defined in the schema seamlessly for missing arguments.
- **Full Error Reporting**: Provides detailed validation errors for easier debugging and correction of input issues.

## Conclusion

@fnet/args is a practical utility for users looking to manage and validate command-line inputs effectively. It provides a structured approach to handling arguments, ensuring that inputs meet specified criteria with minimal hassle. This tool is beneficial for developers who need reliable input validation in their command-line applications.