import minimist from "minimist";
import merge from "merge";
import print from "./print";

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting dot notation.
 * 
 * @param {Object} args - The arguments for the utility.
 * @param {Object} args.schema - A valid JSON Schema for validating the arguments.
 * @param {Array} [args.argv] - An array of command-line arguments to be parsed and validated. Defaults to process.argv.
 * @param {Function} [args.validate] - A precompiled validation function. If not provided, AJV will be dynamically imported to compile the schema.
 * @param {boolean} [args.exitOnError=true] - Whether to exit the process on validation failure. Defaults to true.
 * @param {Object} [args.initial] - Initial arguments to merge with parsed arguments.
 * 
 * @returns {Object|null} The parsed and enriched arguments if valid, otherwise returns the error.
 */
export default async ({ schema, argv = process.argv.slice(2), validate, initial, exitOnError = true }) => {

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
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    process.exit(0);
  }

  // Help command: Provide a help menu if requested, before validation
  if (parsedArgs.version) {

    const { default: url } = await import("node:url");
    const { default: path } = await import("node:path");
    const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
    const { default: fnetUpListFiles } = await import("@fnet/up-list-files");
    const files = fnetUpListFiles({ dir: __dirname, pattern: "package.json", absolute: true });

    if (files.length > 0) {
      const { default: fs } = await import("node:fs");
      const { version } = JSON.parse(fs.readFileSync(files[0]));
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
