import minimist from "minimist";
import merge from "merge";

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting dot notation.
 * 
 * @param {Object} args - The arguments for the utility.
 * @param {Object} args.schema - A valid JSON Schema for validating the arguments.
 * @param {Array} [args.argv] - An array of command-line arguments to be parsed and validated. Defaults to process.argv.
 * @param {Function} [args.validate] - A precompiled validation function. If not provided, AJV will be dynamically imported to compile the schema.
 * @param {boolean} [args.exitOnError=true] - Whether to exit the process on validation failure. Defaults to true.
 * @param {Object} [args.initial] - Initial arguments to merge with parsed arguments.
 * @param {Object} [args.packageCallback] - A callback function to retrieve the package information. 
 * 
 * @returns {Object|null} The parsed and enriched arguments if valid, otherwise returns the error.
 */
export default async ({ schema, argv = process.argv.slice(2), validate, initial, exitOnError = true, packageCallback }) => {

  // Use the provided validate function if it exists, otherwise dynamically import AJV and compile a new one
  if (!validate) {
    const Ajv = (await import('ajv/dist/2020.js')).default;
    const ajv = new Ajv({
      allErrors: true,
      useDefaults: true,
      strict: false,
    });

    if (typeof schema !== 'object' || schema === null) {
      console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
      if (exitOnError) process.exit(1);
      return null;
    }

    // Compile the schema using AJV for validation
    validate = ajv.compile(schema);
  }

  // Parse command-line arguments using minimist
  const parsedArgs = minimist(argv);
  delete parsedArgs._;  // Remove minimist's "_" property

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.help) {
    if(packageCallback){
      const { name, version } = await packageCallback();
      console.log(`Usage: ${name} ${version}`);  
    }
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    process.exit(0);
  }

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.version) {

    if (packageCallback) {
      const { version } = await packageCallback();
      console.log(version);
    }

    process.exit(0);
  }

  // Merge initial arguments with parsedArgs if provided
  const targetArgs = initial ? merge.recursive(initial, parsedArgs) : parsedArgs;

  // Validate the arguments
  const valid = validate(targetArgs);

  // If validation fails
  if (!valid) {
    console.error("Validation Errors:");
    print({ data: validate.errors });
    if (exitOnError) process.exit(1);
    else return { errors: validate.errors };
  }

  // Return the validated and enriched arguments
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
    print({ data: schema, type: "json-schema" });
  } catch (error) {
    console.error("Error displaying schema as YAML:", error);
  }
}
/**
 * Converts a JavaScript object or a JSON Schema to YAML format with colored keys and values,
 * excluding any functions. Primitive types are placed in the same line as their keys.
 * If the `type` is 'json-schema', property keys under 'properties' get a different color and bold.
 * Logs the result to the console with colored output suitable for both light and dark themes.
 *
 * @param {Object} args - The arguments object.
 * @param {Object} args.data - The JavaScript object that will be converted to YAML format.
 * @param {string} [args.type] - The type of the input data. If 'json-schema', property keys under 'properties' get a special color and bold.
 */
async function print({ data, type }){
  // ANSI escape codes for neutral colors suitable for both light and dark themes
  const colors = {
      keyColor: "\x1b[33m",   // Yellow for standard keys
      valueColor: "\x1b[36m", // Cyan for values
      schemaPropertyColor: "\x1b[1m\x1b[35m", // Bold and Purple for schema property keys under 'properties'
      reset: "\x1b[0m"        // Reset color and bold
  };

  /**
   * Default function: Converts a JavaScript object to YAML format with colored keys and values,
   * excluding functions. Primitive values are placed in the same line as their keys.
   * @param {Object|Array} obj - The JavaScript object or array to convert.
   * @param {number} [indent=0] - The current indentation level for nested objects/arrays.
   * @returns {string} The YAML-formatted string with colored keys and values.
   */
  const defaultConvertToYaml = (obj, indent = 0) => {
      const indentation = '  '.repeat(indent);

      if (Array.isArray(obj)) {
          return obj
              .map(item => `${indentation}- ${defaultConvertToYaml(item, indent + 1).trimStart()}`)
              .join('\n');
      } else if (typeof obj === 'object' && obj !== null) {
          return Object.keys(obj)
              .filter(key => typeof obj[key] !== 'function') // Exclude functions
              .map(key => {
                  const value = obj[key];
                  if (typeof value === 'object' && value !== null) {
                      return `${indentation}${colors.keyColor}${key}:${colors.reset}\n${defaultConvertToYaml(value, indent + 1)}`;
                  } else {
                      // Primitive value (string, number, boolean, etc.) in the same line as the key
                      return `${indentation}${colors.keyColor}${key}:${colors.reset} ${colors.valueColor}${value}${colors.reset}`;
                  }
              })
              .join('\n');
      } else if (typeof obj !== 'function') {
          return `${indentation}${colors.valueColor}${obj}${colors.reset}`;
      } else {
          return ''; // Exclude functions
      }
  };

  /**
   * JSON Schema-specific function: Converts a JSON Schema to YAML format with colored and bolded property keys.
   * Only property keys under 'properties' get the special color and bold, their subkeys will remain with default colors.
   * @param {Object|Array} obj - The JSON schema object or array to convert.
   * @param {number} [indent=0] - The current indentation level for nested objects/arrays.
   * @param {boolean} [isInProperties=false] - Indicates if we are inside the 'properties' block of a JSON schema.
   * @returns {string} The YAML-formatted string with colored keys and values.
   */
  const jsonSchemaConvertToYaml = (obj, indent = 0, isInProperties = false) => {
      const indentation = '  '.repeat(indent);

      if (Array.isArray(obj)) {
          return obj
              .map(item => `${indentation}- ${jsonSchemaConvertToYaml(item, indent + 1, isInProperties).trimStart()}`)
              .join('\n');
      } else if (typeof obj === 'object' && obj !== null) {
          return Object.keys(obj)
              .filter(key => typeof obj[key] !== 'function') // Exclude functions
              .map(key => {
                  const value = obj[key];
                  let keyColor = colors.keyColor;

                  // If we are in 'properties', only apply the special color and bold to the first level of property keys
                  if (isInProperties && typeof value === 'object') {
                      keyColor = colors.schemaPropertyColor;
                  }

                  // Detect if we are entering the 'properties' block
                  if (key === 'properties') {
                      return `${indentation}${keyColor}${key}:${colors.reset}\n${jsonSchemaConvertToYaml(value, indent + 1, true)}`;
                  }

                  if (typeof value === 'object' && value !== null) {
                      return `${indentation}${keyColor}${key}:${colors.reset}\n${jsonSchemaConvertToYaml(value, indent + 1, false)}`;
                  } else {
                      // Primitive value (string, number, boolean, etc.) in the same line as the key
                      return `${indentation}${keyColor}${key}:${colors.reset} ${colors.valueColor}${value}${colors.reset}`;
                  }
              })
              .join('\n');
      } else if (typeof obj !== 'function') {
          return `${indentation}${colors.valueColor}${obj}${colors.reset}`;
      } else {
          return ''; // Exclude functions
      }
  };

  // Choose the appropriate function block based on the 'type'
  let yamlString;
  if (type === 'json-schema') {
      yamlString = jsonSchemaConvertToYaml(data);
  } else {
      yamlString = defaultConvertToYaml(data); // Default behavior
  }

  console.log(yamlString);
};