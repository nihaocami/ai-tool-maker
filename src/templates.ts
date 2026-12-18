import type { Operation } from "./operations.js";

export const frameworks = ["ai-sdk", "mastra"] as const;

export type Framework = (typeof frameworks)[number];

export function toolFile(
  operation: Operation,
  framework: Framework,
  extension: string,
) {
  return framework === "mastra"
    ? mastraTool(operation, extension)
    : aiSdkTool(operation, extension);
}

export function indexFile(operations: Operation[], extension: string) {
  return operations
    .map(
      ({ name }) =>
        `export { default as ${name} } from "./${name}${extension}";\n`,
    )
    .join("");
}

function aiSdkTool(operation: Operation, extension: string) {
  return `import { tool } from "ai";
${imports(operation, extension)}

export default tool({
  description: ${JSON.stringify(operation.description)},
  inputSchema: ${inputSchema(operation)},
  execute: ${execute(operation)},
});
`;
}

function mastraTool(operation: Operation, extension: string) {
  return `import { createTool } from "@mastra/core/tools";
${imports(operation, extension)}

export default createTool({
  id: ${JSON.stringify(operation.name)},
  description: ${JSON.stringify(operation.description)},
  inputSchema: ${inputSchema(operation)},
  execute: ${execute(operation)},
});
`;
}

function imports({ name, schemaName }: Operation, extension: string) {
  return `import { ${name} } from "../sdk.gen${extension}";
import { ${schemaName} } from "../zod.gen${extension}";`;
}

function inputSchema({ schemaName, unusedFields }: Operation) {
  if (unusedFields.length === 0) return schemaName;

  const omitted = unusedFields.map((field) => `${field}: true`).join(", ");
  return `${schemaName}.omit({ ${omitted} })`;
}

function execute({ name }: Operation) {
  return `async (input) => {
    const { data, error } = await ${name}(input);
    return error ?? data;
  }`;
}
