import { ast, defineRule, nodeKinds, registerDiagnostic } from "@biomejs/runtime/plugin";

// The syntax list recognizes imports regardless of their formatting or imported symbols.
const imports = nodeKinds("JS_IMPORT", "TS_IMPORT_EQUALS_DECLARATION");

function hasBlankLineBeforeStatement(next) {
  let lineBreaks = 0;
  // An end-of-line comment belongs to the previous import; a standalone leading
  // comment belongs to the next statement. Require padding before that comment,
  // and never count line breaks inside comments as whitespace padding.
  for (const trivia of next.leadingTrivia()) {
    if (trivia.isComment()) break;
    if (trivia.kind === "newline") {
      lineBreaks += (trivia.text.match(/\r\n|\r|\n/g) ?? []).length;
    }
    if (lineBreaks >= 2) return true;
  }
  return false;
}

export const importBlockSpacing = defineRule({
  query: ast("JS_MODULE_ITEM_LIST"),
  run(list) {
    const statements = Array.from(list.children());
    for (let index = 0; index + 1 < statements.length; index++) {
      const current = statements[index];
      const next = statements[index + 1];
      if (!imports.has(current) || imports.has(next) || hasBlankLineBeforeStatement(next)) continue;
      registerDiagnostic(next, "error", "Add a blank line after the import block.");
    }
  },
});
