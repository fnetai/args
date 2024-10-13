import Ajv from "ajv/dist/2020.js";
import minimist from "minimist";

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
    generateHelp(schema);  // Use the generateHelp function for nested properties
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
 * Generates a help menu based on the provided JSON Schema, supporting dot notation.
 * 
 * @param {Object} schema - The JSON Schema that defines the CLI arguments.
 * @param {string} [prefix=""] - Used to prepend parent property names for nested properties.
 */
function generateHelp(schema, prefix = "") {
  if (schema.type === "object" && schema.properties) {
    Object.keys(schema.properties).forEach(key => {
      const prop = schema.properties[key];
      const fullKey = prefix ? `${prefix}.${key}` : key;

      // Handle oneOf, allOf, anyOf, if/then/else structures
      if (prop.oneOf) {
        console.log(`  --${fullKey} (oneOf)`);
        prop.oneOf.forEach((option, index) => {
          console.log(`    Option ${index + 1}: (${option.type})`);
        });
      } else if (prop.anyOf) {
        console.log(`  --${fullKey} (anyOf)`);
        prop.anyOf.forEach((option, index) => {
          console.log(`    Option ${index + 1}: (${option.type})`);
        });
      } else if (prop.allOf) {
        console.log(`  --${fullKey} (allOf)`);
        prop.allOf.forEach((option, index) => {
          console.log(`    Condition ${index + 1}: (${option.type})`);
        });
      } else if (prop.type === "object" && prop.properties) {
        // Recursively generate help for nested objects
        generateHelp(prop, fullKey);
      } else {
        // Show the argument name and type
        console.log(`  --${fullKey} (${prop.type || "undefined"})`);

        // Description if available
        if (prop.description) {
          console.log(`    Description: ${prop.description}`);
        }

        // Enum values
        if (prop.enum) {
          console.log(`    Allowed values: ${prop.enum.join(", ")}`);
        }

        // Minimum and maximum constraints for strings and numbers
        if (prop.minLength !== undefined) {
          console.log(`    Minimum length: ${prop.minLength}`);
        }
        if (prop.maxLength !== undefined) {
          console.log(`    Maximum length: ${prop.maxLength}`);
        }
        if (prop.minimum !== undefined) {
          console.log(`    Minimum value: ${prop.minimum}`);
        }
        if (prop.maximum !== undefined) {
          console.log(`    Maximum value: ${prop.maximum}`);
        }

        // Pattern for strings
        if (prop.pattern) {
          console.log(`    Must match pattern: ${prop.pattern}`);
        }

        // Default value
        if (prop.default !== undefined) {
          console.log(`    Default: ${prop.default}`);
        }

        // Required if applicable
        if (schema.required && schema.required.includes(key)) {
          console.log(`    Required`);
        }

        console.log("");  // Add a blank line between entries for clarity
      }
    });
  }

  // Handle if/then/else structures
  if (schema.if) {
    console.log(`If --${Object.keys(schema.if.properties)[0]} is provided, then the following conditions apply:`);
    if (schema.then) {
      generateHelp(schema.then, prefix);  // Recursively handle the "then" schema
    }
    if (schema.else) {
      console.log("Otherwise:");
      generateHelp(schema.else, prefix);  // Recursively handle the "else" schema
    }
  }
}