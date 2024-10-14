import Ajv from "ajv/dist/2020.js";
import minimist from "minimist";
import print from "./print";
import merge from "merge";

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
export default async ({ schema, argv = process.argv.slice(2), initial, exitOnError = true }) => {
  // Initialize AJV with format and error support, and use defaults from the schema
  const ajv = new Ajv({ allErrors: true, useDefaults: true, formats: { email: true }, strict: false });

  if (typeof schema !== 'object' || schema === null) {
    console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
    if (exitOnError) process.exit(1);
    return null;
  }

  // Parse command-line arguments using minimist
  const parsedArgs = minimist(argv);
  delete parsedArgs._;  // Remove minimist's "_" property

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.help || parsedArgs.h) {
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    process.exit(0);
  }

  // TODO: Merge initial arguments with parsedArgs if provided
  const targetArgs = initial ? merge.recursive(initial, parsedArgs) : parsedArgs;

  // Compile the schema using AJV for validation and applying defaults
  const validate = ajv.compile(schema);
  const valid = validate(targetArgs);

  // If validation fails
  if (!valid) {
    console.error("Validation Errors:");
    print({ data: validate.errors });
    // const highlighted = highlight(JSON.stringify(validate.errors, null, 2), { language: 'json', ignoreIllegals: true });
    // console.log(highlighted);
    if (exitOnError) process.exit(1);
    else return { errors: validate.errors };
  }

  // AJV has already modified parsedArgs in place, applying defaults where needed
  return targetArgs;
};

/**
 * Displays the JSON schema in YAML format using the @fnet/yaml library and highlights it using cli-highlight.
 * 
 * @param {Object} schema - The JSON Schema to be converted to YAML format.
 */
async function displaySchemaAsYaml(schema) {
  try {
    // const yamlRaw = await yamlProcessor.stringify(schema);
    // const highlighted = highlight(yamlRaw, { language: 'yaml', ignoreIllegals: true });
    // console.log(highlighted);
    print({ data: schema });
  } catch (error) {
    console.error("Error displaying schema as YAML:", error);
  }
}