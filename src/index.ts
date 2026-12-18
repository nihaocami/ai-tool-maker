#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { Command, Option } from "commander";
import { generate } from "./generate.js";
import { frameworks } from "./templates.js";

const program = new Command();

program
  .name("aitm")
  .description("Generate AI tools from an OpenAPI spec")
  .argument("<destination>", "path to the output directory")
  .argument("<openapiSpec>", "path to the OpenAPI spec file")
  .addOption(
    new Option(
      "-f, --framework <framework>",
      "which framework the tools are for",
    )
      .choices(frameworks)
      .default("ai-sdk"),
  )
  .option("-c, --config <config>", "path to your API client config file")
  .action(async (destination, openapiSpec, options) => {
    const spec = path.resolve(openapiSpec);

    if (!fs.existsSync(spec)) {
      program.error(`OpenAPI spec not found at ${spec}`);
    }

    await generate({
      spec,
      output: path.resolve(destination),
      framework: options.framework,
      clientConfig: options.config && path.resolve(options.config),
    });
  });

await program.parseAsync();
