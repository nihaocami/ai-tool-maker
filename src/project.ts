import ts from "typescript";

const { ModuleKind, ModuleResolutionKind } = ts;

export function importExtension(outputDir: string) {
  const tsConfigPath = ts.findConfigFile(outputDir, ts.sys.fileExists);
  if (!tsConfigPath) return "";

  const { config } = ts.readConfigFile(tsConfigPath, ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, outputDir);

  const usesNodeResolution =
    options.moduleResolution === ModuleResolutionKind.Node16 ||
    options.moduleResolution === ModuleResolutionKind.NodeNext ||
    options.module === ModuleKind.Node16 ||
    options.module === ModuleKind.NodeNext;

  return usesNodeResolution ? ".js" : "";
}
