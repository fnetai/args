import Node from "../src";

export default async () => {
  const schema1 = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "name": { "type": "string", "description": "User's name", "minLength": 1, "maxLength": 50 },
      "age": { "type": "integer", "description": "User's age", "minimum": 0, "maximum": 120 }
    },
    "required": ["name"]
  };

  const argv1 = ["--name", "John", "--age", "30"];
  const argv2 = ["--age", "25"];
  const argv3 = ["--name", "John", "--age", "twenty"];

  // Test 1: Valid arguments
  const test1 = await Node({ options: { schema: schema1 }, argv: argv1 });
  console.log("Test 1 (Valid):", test1.errors ? "Invalid input." : test1);

  // Test 2: Missing required argument
  const test2 = await Node({ options: { schema: schema1 }, argv: argv2 });
  console.log("Test 2 (Missing Required Argument):", test2.errors ? "Invalid input." : test2);

  // Test 3: Invalid type for argument
  const test3 = await Node({ options: { schema: schema1 }, argv: argv3 });
  console.log("Test 3 (Invalid Type):", test3.errors ? "Invalid input." : test3);

  // Test Schema 2: Enum and pattern testing
  const schema2 = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "color": { "type": "string", "description": "Favorite color", "enum": ["red", "green", "blue"] },
      "email": { "type": "string", "description": "User's email", "format": "email" }
    },
    "required": ["color"]
  };

  const argv4 = ["--color", "red", "--email", "test@example.com"];
  const argv5 = ["--color", "yellow"];
  const argv6 = ["--color", "blue", "--email", "invalid-email"];

  // Test 4: Valid enum and format
  const test4 = await Node({ options: { schema: schema2 }, argv: argv4 });
  console.log("Test 4 (Valid Enum and Format):", test4.errors ? "Invalid input." : test4);

  // Test 5: Invalid enum value
  const test5 = await Node({ options: { schema: schema2 }, argv: argv5 });
  console.log("Test 5 (Invalid Enum):", test5.errors ? "Invalid input." : test5);

  // Test 6: Invalid email format
  const test6 = await Node({ options: { schema: schema2 }, argv: argv6 });
  console.log("Test 6 (Invalid Email Format):", test6.errors ? "Invalid input." : test6);
};