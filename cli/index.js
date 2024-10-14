import Node from "../src";

export default async () => {
  // Test Schema 1: Basic types, required, minLength, maxLength
  const schema1 = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "username": { "type": "string", "minLength": 3, "maxLength": 15 },
      "age": { "type": "integer", "minimum": 18, "maximum": 99 }
    },
    "required": ["username"]
  };

  const argv1 = ["--username", "John", "--age", "25"];
  const argv2 = ["--age", "25"];  // Missing required username
  const argv3 = ["--username", "Jo", "--age", "25"];  // minLength violated
  const argv4 = ["--username", "LongUsernameExceedsMaxLength", "--age", "25"];  // maxLength violated
  const argv5 = ["--username", "John", "--age", "15"];  // Age below minimum
  const argv6 = ["--username", "John", "--age", "100"];  // Age above maximum
  const argvHelp1 = ["--help"];  // Help command

  console.log("Version", await Node({ schema: schema1, argv: ["--version"], initial: { hello: "world" }, exitOnError: false }));

  // Test 1: Valid arguments
  console.log("Test 1 (Valid):", await Node({ schema: schema1, argv: argv1, initial: { hello: "world" }, exitOnError: false }));

  // Test 2: Missing required argument
  console.log("Test 2 (Missing Required Argument):", await Node({ schema: schema1, argv: argv2, exitOnError: false }));

  // Test 3: minLength violated
  console.log("Test 3 (minLength violated):", await Node({ schema: schema1, argv: argv3, exitOnError: false }));

  // Test 4: maxLength violated
  console.log("Test 4 (maxLength violated):", await Node({ schema: schema1, argv: argv4, exitOnError: false }));

  // Test 5: minimum violated
  console.log("Test 5 (Minimum violated):", await Node({ schema: schema1, argv: argv5, exitOnError: false }));

  // Test 6: maximum violated
  console.log("Test 6 (Maximum violated):", await Node({ schema: schema1, argv: argv6, exitOnError: false }));

  // Test Help for Schema 1
  console.log("Test Help (Schema 1):", await Node({ schema: schema1, argv: argvHelp1, exitOnError: false }));


  // Test Schema 2: Enum, pattern, format
  const schema2 = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "status": { "type": "string", "enum": ["active", "inactive", "pending"] },
      "email": { "type": "string", "format": "email" },
      "zipcode": { "type": "string", "pattern": "^[0-9]{5}$" }
    },
    "required": ["status", "email"]
  };

  const argv7 = ["--status", "active", "--email", "user@example.com", "--zipcode", "12345"];
  const argv8 = ["--status", "unknown", "--email", "user@example.com"];  // Invalid enum value
  const argv9 = ["--status", "active", "--email", "invalid-email", "--zipcode", "12345"];  // Invalid email format
  const argv10 = ["--status", "active", "--email", "user@example.com", "--zipcode", "ABCDE"];  // Invalid pattern
  const argvHelp2 = ["--help"];  // Help command for Schema 2

  // Test 7: Valid enum, format and pattern
  console.log("Test 7 (Valid Enum, Format, Pattern):", await Node({ schema: schema2, argv: argv7, exitOnError: false }));

  // Test 8: Invalid enum value
  console.log("Test 8 (Invalid Enum):", await Node({ schema: schema2, argv: argv8, exitOnError: false }));

  // Test 9: Invalid email format
  console.log("Test 9 (Invalid Email Format):", await Node({ schema: schema2, argv: argv9, exitOnError: false }));

  // Test 10: Invalid pattern
  console.log("Test 10 (Invalid Pattern):", await Node({ schema: schema2, argv: argv10, exitOnError: false }));

  // Test Help for Schema 2
  console.log("Test Help (Schema 2):", await Node({ schema: schema2, argv: argvHelp2, exitOnError: false }));


  // Test Schema 3: oneOf, allOf, anyOf, if/then/else
  const schema3 = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "value": { "oneOf": [{ "type": "string" }, { "type": "number" }] },
      "age": { "allOf": [{ "type": "integer" }, { "minimum": 18 }] },
      "status": { "type": "string" }
    },
    "if": { "properties": { "status": { "const": "active" } } },
    "then": { "required": ["age"] },
    "else": { "required": ["value"] }
  };

  const argv11 = ["--status", "active", "--age", "25"];  // Active status, age required
  const argv12 = ["--status", "inactive", "--value", "some value"];  // Inactive status, value required
  const argv13 = ["--status", "active", "--value", "some value"];  // Active status, but missing age
  const argvHelp3 = ["--help"];  // Help command for Schema 3

  // Test 11: Valid oneOf, allOf, if/then
  console.log("Test 11 (Valid if/then):", await Node({ schema: schema3, argv: argv11, exitOnError: false }));

  // Test 12: Valid else
  console.log("Test 12 (Valid else):", await Node({ schema: schema3, argv: argv12, exitOnError: false }));

  // Test 13: Missing required field based on if/then
  console.log("Test 13 (Missing age in if/then):", await Node({ schema: schema3, argv: argv13, exitOnError: false }));

  // Test Help for Schema 3
  console.log("Test Help (Schema 3):", await Node({ schema: schema3, argv: argvHelp3, exitOnError: false }));
};