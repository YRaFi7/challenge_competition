const ts = require('typescript');
const fs = require('fs');

const program = ts.createProgram(['src/app/admin/page.tsx'], {
  noEmit: true,
  jsx: ts.JsxEmit.ReactJSX,
  moduleResolution: ts.ModuleResolutionKind.NodeJs,
  target: ts.ScriptTarget.ES2022,
  skipLibCheck: true,
});

const diagnostics = ts.getPreEmitDiagnostics(program);
const adminDiagnostics = diagnostics.filter(d => d.file && d.file.fileName.includes('admin'));

console.log('Diagnostics count for admin/page.tsx:', adminDiagnostics.length);
for (const diag of adminDiagnostics) {
  const { line, character } = diag.file.getLineAndCharacterOfPosition(diag.start);
  const message = ts.flattenDiagnosticMessageText(diag.messageText, '\n');
  console.log(`${diag.file.fileName} (${line + 1},${character + 1}): ${message}`);
}
