import Ajv from "ajv/dist/2020.js";
import minimist from "minimist";

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting aliases directly in the schema.
 * 
 * @param {Object} args - The arguments for the utility.
 * @param {Object} args.options - A JSON object defining the command-line options and validation schema.
 * @param {Object} args.options.schema - A valid JSON Schema that also includes 'alias' properties for arguments.
 * @param {Array} args.argv - An array of command-line arguments to be parsed and validated.
 * 
 * @returns {Object|null} The parsed arguments if valid, otherwise returns the error.
 */
export default async (args) => {
  // Initialize AJV with format and error support
  const ajv = new Ajv({ allErrors: true, useDefaults: true, formats: { email: true } });

  // Extract schema from the options
  const { schema, description = "" } = args.options;

  if (typeof schema !== 'object' || schema === null) {
    console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
    return null;
  }

  // Prepare aliases and defaults from schema
  const aliases = {};
  const defaults = {};

  // Loop through schema properties to extract aliases and defaults
  Object.keys(schema.properties).forEach(key => {
    const prop = schema.properties[key];

    // If 'alias' is defined in the schema, map it to minimist alias structure
    if (prop.alias) {
      aliases[key] = prop.alias;
    }

    // If 'default' is defined in the schema, set it in defaults
    if (prop.default !== undefined) {
      defaults[key] = prop.default;
    }
  });

  // Parse command-line arguments using minimist with extracted aliases and defaults
  const parsedArgs = minimist(args.argv, {
    default: defaults,
    alias: aliases
  });

  // Debug: print parsedArgs to understand its structure
  console.log("Parsed Arguments:", parsedArgs);

  // If no arguments are passed
  if (Object.keys(parsedArgs).length === 1 && parsedArgs._.length === 0) {
    console.error("No arguments provided.");
    return null;
  }

  // Compile the schema using AJV for validation
  const validate = ajv.compile(schema);
  const valid = validate(parsedArgs);

  // If validation fails, return the errors
  if (!valid) {
    console.error("Validation Errors:", JSON.stringify(validate.errors, null, 2));
    return { errors: validate.errors };
  }

  // Help command: Provide a help menu if requested
  if (parsedArgs.help || parsedArgs.h) {
    console.log(`Usage: ${description}`);
    console.log("Options:");
    Object.keys(schema.properties).forEach(key => {
      const prop = schema.properties[key];
      console.log(`  --${key} (${prop.type}) : ${prop.description || "No description provided"}`);
      if (prop.alias) {
        console.log(`    Alias: -${prop.alias}`);
      }
    });
    return null;
  }

  // If validation passes, return the valid arguments
  return parsedArgs;
};