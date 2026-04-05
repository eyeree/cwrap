import * as vscode from 'vscode';
import { getConfig, getLanguageConfig } from './config';
import { detectComment } from './commentDetector';
import { wrapCommentText, extractCommentText } from './wrapper';
import { LanguageConfig, CommentContext } from './types';

/**
 * Wrap the comment block at the current cursor position.
 */
export async function wrapCommentAtCursor(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  const langConfig = getLanguageConfig(editor.document.languageId);
  if (!langConfig) {
    vscode.window.showInformationMessage(
      `CWrap: No comment syntax configured for language "${editor.document.languageId}". ` +
      `Add it in settings under cwrap.languages.`
    );
    return;
  }

  const config = getConfig();
  const position = editor.selection.active;

  const block = findCommentBlock(editor.document, position.line, langConfig, config.column);
  if (!block) {
    return;
  }

  const replacement = rewrapBlock(editor.document, block, langConfig, config.column);

  const range = new vscode.Range(
    new vscode.Position(block.startLine, 0),
    new vscode.Position(block.endLine, editor.document.lineAt(block.endLine).text.length)
  );

  await editor.edit((editBuilder) => {
    editBuilder.replace(range, replacement);
  });
}

/**
 * Wrap all comment blocks in the current file.
 */
export async function wrapFileComments(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  const langConfig = getLanguageConfig(editor.document.languageId);
  if (!langConfig) {
    vscode.window.showInformationMessage(
      `CWrap: No comment syntax configured for language "${editor.document.languageId}".`
    );
    return;
  }

  const config = getConfig();
  const document = editor.document;
  const edits: { range: vscode.Range; text: string }[] = [];

  let lineNum = 0;
  while (lineNum < document.lineCount) {
    const line = document.lineAt(lineNum).text;
    const ctx = detectComment(line, langConfig, config.column);

    if (ctx) {
      const block = findCommentBlock(document, lineNum, langConfig, config.column);
      if (block) {
        const replacement = rewrapBlock(document, block, langConfig, config.column);
        const range = new vscode.Range(
          new vscode.Position(block.startLine, 0),
          new vscode.Position(block.endLine, document.lineAt(block.endLine).text.length)
        );
        edits.push({ range, text: replacement });
        lineNum = block.endLine + 1;
        continue;
      }
    }
    lineNum++;
  }

  if (edits.length > 0) {
    await editor.edit((editBuilder) => {
      for (let i = edits.length - 1; i >= 0; i--) {
        editBuilder.replace(edits[i].range, edits[i].text);
      }
    });
  }
}

interface CommentBlock {
  startLine: number;
  endLine: number;
  isDocComment: boolean;
}

function findCommentBlock(
  document: vscode.TextDocument,
  lineNum: number,
  langConfig: LanguageConfig,
  wrapColumn: number
): CommentBlock | undefined {
  const line = document.lineAt(lineNum).text;
  const ctx = detectComment(line, langConfig, wrapColumn);
  if (!ctx) {
    return undefined;
  }

  // For block comments (doc comments), find the full /** ... */ range
  if (ctx.kind === 'blockOpen' || ctx.kind === 'blockBody' || ctx.kind === 'blockClose') {
    return findBlockCommentRange(document, lineNum, langConfig, wrapColumn);
  }

  // For line comments, expand by matching continuation prefix
  let startLine = lineNum;
  while (startLine > 0) {
    const prevCtx = detectComment(document.lineAt(startLine - 1).text, langConfig, wrapColumn);
    if (prevCtx && prevCtx.kind === 'line' && prevCtx.continuationPrefix === ctx.continuationPrefix) {
      startLine--;
    } else {
      break;
    }
  }

  let endLine = lineNum;
  while (endLine + 1 < document.lineCount) {
    const nextCtx = detectComment(document.lineAt(endLine + 1).text, langConfig, wrapColumn);
    if (nextCtx && nextCtx.kind === 'line' && nextCtx.continuationPrefix === ctx.continuationPrefix) {
      endLine++;
    } else {
      break;
    }
  }

  return { startLine, endLine, isDocComment: false };
}

function findBlockCommentRange(
  document: vscode.TextDocument,
  lineNum: number,
  langConfig: LanguageConfig,
  wrapColumn: number
): CommentBlock | undefined {
  // Search upward for the opening line
  let startLine = lineNum;
  while (startLine > 0) {
    const ctx = detectComment(document.lineAt(startLine).text, langConfig, wrapColumn);
    if (ctx?.kind === 'blockOpen') {
      break;
    }
    startLine--;
  }

  // Verify we found an opener
  const startCtx = detectComment(document.lineAt(startLine).text, langConfig, wrapColumn);
  if (!startCtx || startCtx.kind !== 'blockOpen') {
    return undefined;
  }

  // Search downward for the closing line
  let endLine = lineNum;
  while (endLine < document.lineCount - 1) {
    const ctx = detectComment(document.lineAt(endLine).text, langConfig, wrapColumn);
    if (ctx?.kind === 'blockClose') {
      break;
    }
    endLine++;
  }

  // Verify we found a closer
  const endCtx = detectComment(document.lineAt(endLine).text, langConfig, wrapColumn);
  if (!endCtx || endCtx.kind !== 'blockClose') {
    return undefined;
  }

  return { startLine, endLine, isDocComment: true };
}

function rewrapBlock(
  document: vscode.TextDocument,
  block: CommentBlock,
  langConfig: LanguageConfig,
  wrapColumn: number
): string {
  if (block.isDocComment) {
    return rewrapDocComment(document, block, langConfig, wrapColumn);
  }
  return rewrapLineComments(document, block, langConfig, wrapColumn);
}

function rewrapLineComments(
  document: vscode.TextDocument,
  block: CommentBlock,
  langConfig: LanguageConfig,
  wrapColumn: number
): string {
  const firstCtx = detectComment(document.lineAt(block.startLine).text, langConfig, wrapColumn)!;
  const allText = gatherText(document, block.startLine, block.endLine, firstCtx);
  const newLines = wrapCommentText(allText, firstCtx);
  return newLines.join('\n');
}

function rewrapDocComment(
  document: vscode.TextDocument,
  block: CommentBlock,
  langConfig: LanguageConfig,
  wrapColumn: number
): string {
  const lines: string[] = [];

  // Preserve the opening line as-is
  const openLine = document.lineAt(block.startLine).text;
  const openCtx = detectComment(openLine, langConfig, wrapColumn)!;

  // Check if the opening line has text after "/**"
  const openText = extractOpeningText(openLine, openCtx);

  // Build the body continuation context (the " * " prefix)
  const bodyCtx: CommentContext = {
    kind: 'blockBody',
    prefix: '* ',
    indent: openCtx.indent + ' ',
    continuationPrefix: openCtx.indent + ' * ',
    textWidth: wrapColumn - (openCtx.indent + ' * ').length,
  };

  // Gather all body text
  const textParts: string[] = [];

  if (openText) {
    textParts.push(openText);
  }

  // Gather text from body lines (between open and close)
  for (let i = block.startLine + 1; i < block.endLine; i++) {
    const lineText = document.lineAt(i).text;
    const lineCtx = detectComment(lineText, langConfig, wrapColumn);
    if (lineCtx && lineCtx.kind === 'blockBody') {
      textParts.push(extractCommentText(lineText, lineCtx));
    }
  }

  const allText = textParts.join(' ').replace(/\s+/g, ' ').trim();

  // Opening line — always just the opener
  lines.push(openCtx.indent + '/**');

  // Wrapped body lines
  if (allText) {
    const wrappedBody = wrapCommentText(allText, bodyCtx);
    lines.push(...wrappedBody);
  }

  // Closing line
  lines.push(openCtx.indent + ' */');

  return lines.join('\n');
}

function extractOpeningText(line: string, _ctx: CommentContext): string {
  // Extract text after "/**" or "/* "
  const match = line.match(/^\s*\/\*\*?\s?(.*)/);
  if (!match) {
    return '';
  }
  return match[1].trim();
}

function gatherText(
  document: vscode.TextDocument,
  startLine: number,
  endLine: number,
  ctx: CommentContext
): string {
  const parts: string[] = [];
  for (let i = startLine; i <= endLine; i++) {
    parts.push(extractCommentText(document.lineAt(i).text, ctx));
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
