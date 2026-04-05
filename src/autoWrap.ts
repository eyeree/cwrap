import * as vscode from 'vscode';
import { getConfig, getLanguageConfig } from './config';
import { detectComment } from './commentDetector';
import { wrapCommentText, extractCommentText } from './wrapper';

/**
 * Handle document changes for auto-wrapping comments as the user types.
 */
export function handleDocumentChange(event: vscode.TextDocumentChangeEvent): void {
  const config = getConfig();
  if (!config.autoWrap) {
    return;
  }

  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document !== event.document) {
    return;
  }

  const langConfig = getLanguageConfig(editor.document.languageId);
  if (!langConfig) {
    return;
  }

  // Only process single-character insertions (typing)
  if (event.contentChanges.length !== 1) {
    return;
  }

  const change = event.contentChanges[0];
  if (change.text.length !== 1 || change.text === '\n') {
    return;
  }

  const lineNum = change.range.start.line;
  const line = editor.document.lineAt(lineNum).text;

  // Check if this line exceeds the wrap column
  if (line.length <= config.column) {
    return;
  }

  const ctx = detectComment(line, langConfig, config.column);
  if (!ctx) {
    return;
  }

  // Only auto-wrap line comments and block body lines, not openers/closers
  if (ctx.kind === 'blockOpen' || ctx.kind === 'blockClose') {
    return;
  }

  // Extract text and re-wrap
  const text = extractCommentText(line, ctx);
  const wrapped = wrapCommentText(text, ctx);

  if (wrapped.length <= 1) {
    return;
  }

  // Replace the current line with the wrapped version
  const range = new vscode.Range(
    new vscode.Position(lineNum, 0),
    new vscode.Position(lineNum, line.length)
  );

  // Use setImmediate-style to avoid re-entrant edits
  setTimeout(() => {
    editor.edit(
      (editBuilder) => {
        editBuilder.replace(range, wrapped.join('\n'));
      },
      { undoStopBefore: false, undoStopAfter: true }
    ).then(() => {
      // Move cursor to end of the last wrapped line
      const lastLineNum = lineNum + wrapped.length - 1;
      const lastLineLength = wrapped[wrapped.length - 1].length;
      const newPos = new vscode.Position(lastLineNum, lastLineLength);
      editor.selection = new vscode.Selection(newPos, newPos);
    });
  }, 0);
}
