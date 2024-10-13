import Node from "../src";

export default async () => {
  // Example schemas and arguments for testing
  const schema1 = {
    // "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "User's name",
        "minLength": 1
      },
      "age": {
        "type": "integer",
        "description": "User's age",
        "minimum": 0
      }
    },
    "required": ["name"]
  };

  const argv1 = ["--name", "John", "--age", "30"];

  // Test 1: Valid arguments
  let test1 = await Node({ schema: schema1, argv: argv1 });
  console.log("Test 1 (Valid):", test1);

  // Test 2: Missing required argument
  const argv2 = ["--age", "25"];
  try {
    let test2 = await Node({ schema: schema1, argv: argv2 });
    console.log("Test 2 (Missing Required Argument):", test2);
  } catch (error) {
    console.error("Test 2 Error:", error);
  }

  // Test 3: Invalid type for argument
  const argv3 = ["--name", "John", "--age", "twenty"];
  try {
    let test3 = await Node({ schema: schema1, argv: argv3 });
    console.log("Test 3 (Invalid Type):", test3);
  } catch (error) {
    console.error("Test 3 Error:", error);
  }
};

/*
Explanation:
1. Import `Node` from the source file:
   - This imports the main function to be tested.

2. Define example schemas and argument arrays:
   - `schema1` is a JSON Schema that defines properties for `name` (string) and `age` (integer).
   - `argv1`, `argv2`, and `argv3` are arrays simulating different command-line arguments for testing.

3. Test 1 (Valid Arguments):
   - Calls `Node` with a valid schema and argument array.
   - Logs the valid arguments to the console.

4. Test 2 (Missing Required Argument):
   - Tests a scenario where a required argument (`name`) is missing.
   - Catches any errors and logs them to the console.

5. Test 3 (Invalid Type for Argument):
   - Tests a scenario where `age` is provided as a non-integer value (`twenty`).
   - Catches any errors and logs them to the console.
*/