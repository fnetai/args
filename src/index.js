import Ajv from "ajv/dist/2020.js";
import minimist from "minimist";
import yamlProcessor from '@fnet/yaml';
import { highlight } from 'cli-highlight';  // Named import for highlight

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting dot notation.
 * 
 * @param {Object} args - The arguments for the utility.
 * @param {Object} args.options - A JSON object defining the command-line options and validation schema.
 * @param {Object} args.options.schema - A valid JSON Schema for validating the arguments.
 * @param {Array} args.argv - An array of command-line arguments to be parsed and validated.
 * 
 * @returns {Object|null} The parsed arguments if valid, otherwise returns the error.
 */
export default async (args) => {
  // Initialize AJV with format and error support
  const ajv = new Ajv({ allErrors: true, useDefaults: true, formats: { email: true }, strict: false });

  // Extract schema from the options
  const { schema, description = "" } = args.options;

  if (typeof schema !== 'object' || schema === null) {
    console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
    return null;
  }

  // Parse command-line arguments using minimist
  const parsedArgs = minimist(args.argv);

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.help || parsedArgs.h) {
    console.log(`Usage: ${description}`);
    console.log("Options:");
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    return null;  // Skip validation and exit early
  }

  // Prepare defaults from schema
  const defaults = {};

  // Loop through schema properties to extract defaults
  Object.keys(schema.properties).forEach(key => {
    const prop = schema.properties[key];

    // If 'default' is defined in the schema, set it in defaults
    if (prop.default !== undefined) {
      defaults[key] = prop.default;
    }
  });

  // Debug: print parsedArgs to understand its structure
  console.log("Parsed Arguments:", parsedArgs);

  // Compile the schema using AJV for validation
  const validate = ajv.compile(schema);
  const valid = validate(parsedArgs);

  // If validation fails, return the errors
  if (!valid) {
    console.error("Validation Errors:", JSON.stringify(validate.errors, null, 2));
    return { errors: validate.errors };
  }

  // If validation passes, return the valid arguments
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