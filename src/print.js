/**
 * Converts a JavaScript object to YAML format with colored keys and values,
 * excluding any functions. Primitive types are placed in the same line as their keys.
 * Logs the result to the console with colored output suitable for both light and dark themes.
 *
 * @param {Object} args - The arguments object.
 * @param {Object} args.data - The JavaScript object that will be converted to YAML format.
 */
export default async ({ data }) => {
  // ANSI escape codes for neutral colors suitable for both light and dark themes
  const colors = {
      keyColor: "\x1b[33m",   // Yellow
      valueColor: "\x1b[36m", // Cyan
      reset: "\x1b[0m"
  };

  /**
   * Recursively converts an object or array to YAML format with colored output,
   * excluding any functions. Primitive values are placed in the same line as their keys.
   * @param {Object|Array} obj - The JavaScript object or array to convert.
   * @param {number} [indent=0] - The current indentation level for nested objects/arrays.
   * @returns {string} The YAML-formatted string with colored keys and values.
   */
  const convertToYaml = (obj, indent = 0) => {
      const indentation = '  '.repeat(indent);
      if (Array.isArray(obj)) {
          return obj
              .map(item => `${indentation}- ${convertToYaml(item, indent + 1).trimStart()}`)
              .join('\n');
      } else if (typeof obj === 'object' && obj !== null) {
          return Object.keys(obj)
              .filter(key => typeof obj[key] !== 'function') // Exclude functions
              .map(key => {
                  const value = obj[key];
                  if (typeof value === 'object' && value !== null) {
                      return `${indentation}${colors.keyColor}${key}:${colors.reset}\n${convertToYaml(value, indent + 1)}`;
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

  const yamlString = convertToYaml(data);
  console.log(yamlString);
};