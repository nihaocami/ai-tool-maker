import fs from "node:fs";
import path from "node:path";
import { createClient } from "@hey-api/openapi-ts";
import { readOperations } from "./operations.js";
import { importExtension } from "./project.js";
import { indexFile, toolFile, type Framework } from "./templates.js";

type Options = {
  spec: string;
  output: string;
  framework: Framework;
  clientConfig?: string;
};

export async function generate({
  spec,
  output,
  framework,
  clientConfig,
}: Options) {
  const extension = importExtension(output);

  await createClient({
    input: spec,
    output: { path: output, importFileExtension: extension },
    plugins: [
      {
        name: "@hey-api/client-fetch",
        runtimeConfigPath: clientConfig?.replace(/\.ts$/, extension),
      },
      { name: "zod", metadata: true, requests: { shouldExtract: true } },
      { name: "@hey-api/sdk", validator: { request: "zod" } },
    ],
  });

  console.log(`⏳ Generating ${framework} tools`);

  const operations = readOperations(output);
  const toolsDir = path.join(output, "tools");
  fs.mkdirSync(toolsDir, { recursive: true });

  for (const operation of operations) {
    const file = path.join(toolsDir, `${operation.name}.ts`);
    fs.writeFileSync(file, toolFile(operation, framework, extension));
  }
  fs.writeFileSync(
    path.join(toolsDir, "index.ts"),
    indexFile(operations, extension),
  );

  console.log(`🚀 Generated ${operations.length} tools in ${toolsDir}`);
}
