import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

export type Operation = {
  name: string;
  description: string;
  schemaName: string;
  unusedFields: string[];
};

export function readOperations(clientDir: string): Operation[] {
  const sdk = parse(path.join(clientDir, "sdk.gen.ts"));
  const zod = parse(path.join(clientDir, "zod.gen.ts"));
  const schemas = new Map(
    exportedConstants(zod).map((d) => [d.name.getText(), d]),
  );

  return exportedConstants(sdk).flatMap((declaration) => {
    const name = declaration.name.getText();
    const schemaName = `z${name[0].toUpperCase()}${name.slice(1)}Data`;
    const schema = schemas.get(schemaName);

    if (!schema) {
      console.warn(`⚠️  Skipping ${name}: no ${schemaName} schema found`);
      return [];
    }

    return [
      {
        name,
        description: jsDocText(declaration) || name,
        schemaName,
        unusedFields: neverFields(schema),
      },
    ];
  });
}

function parse(file: string) {
  const source = fs.readFileSync(file, "utf8");
  return ts.createSourceFile(file, source, ts.ScriptTarget.ESNext, true);
}

function exportedConstants(file: ts.SourceFile) {
  return file.statements
    .filter(ts.isVariableStatement)
    .filter((statement) =>
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
    )
    .flatMap((statement) => [...statement.declarationList.declarations]);
}

function jsDocText(declaration: ts.VariableDeclaration) {
  return ts
    .getJSDocCommentsAndTags(declaration)
    .filter(ts.isJSDoc)
    .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? "")
    .join("\n")
    .trim();
}

function neverFields(schema: ts.VariableDeclaration) {
  const call = schema.initializer;
  if (!call || !ts.isCallExpression(call)) return [];

  const shape = call.arguments[0];
  if (!shape || !ts.isObjectLiteralExpression(shape)) return [];

  return shape.properties
    .filter(ts.isPropertyAssignment)
    .filter(
      (property) => property.initializer.getText() === "z.never().optional()",
    )
    .map((property) => property.name.getText());
}
