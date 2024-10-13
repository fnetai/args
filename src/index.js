import Ajv from "ajv/dist/2020.js";
import minimist from "minimist";
import yamlProcessor from '@fnet/yaml';
import { highlight } from 'cli-highlight';  // For syntax highlighting

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting dot notation.
 * 
 * @param {Object} args - The arguments for the utility.
 * @param {Object} args.schema - A valid JSON Schema for validating the arguments.
 * @param {Array} [args.argv] - An array of command-line arguments to be parsed and validated. Defaults to process.argv.
 * @param {boolean} [args.exitOnError=true] - Whether to exit the process on validation failure. Defaults to true.
 * 
 * @returns {Object|null} The parsed and enriched arguments if valid, otherwise returns the error.
 */
export default async ({ schema, argv = process.argv.slice(2), exitOnError = true }) => {
  // Initialize AJV with format and error support, and use defaults from the schema
  const ajv = new Ajv({ allErrors: true, useDefaults: true, formats: { email: true }, strict: false });

  if (typeof schema !== 'object' || schema === null) {
    console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
    if (exitOnError) process.exit(1);
    return null;
  }

  // Parse command-line arguments using minimist
  const parsedArgs = minimist(argv);

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.help || parsedArgs.h) {
    console.log("Options:");
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    return null;  // Skip validation and exit early
  }

  // Compile the schema using AJV for validation and applying defaults
  const validate = ajv.compile(schema);
  const valid = validate(parsedArgs);

  // If validation fails
  if (!valid) {
    console.error("Validation Errors:", JSON.stringify(validate.errors, null, 2));
    if (exitOnError) process.exit(1);
    return { errors: validate.errors };
  }

  // AJV has already modified parsedArgs in place, applying defaults where needed
  return parsedArgs;
};

/**
 * Displays the JSON schema in YAML format using the @fnet/yaml library and highlights it using cli-highlight.
 * 
 * @param {Object} schema - The JSON Schema to be converted to YAML format.
 */
async function displaySchemaAsYaml(schema) {
  try {
    // Convert JSON schema to string for processing by @fnet/yaml
    const schemaAsString = JSON.stringify(schema, null, 2);

    // Process the schema string to YAML using @fnet/yaml
    const result = await yamlProcessor({ content: schemaAsString });

    // Highlight and display the processed YAML
    const highlightedYaml = highlight(result.content, { language: 'yaml', ignoreIllegals: true });
    console.log(highlightedYaml);
  } catch (error) {
    console.error("Error displaying schema as YAML:", error);
  }
}