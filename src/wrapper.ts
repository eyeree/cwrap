import { CommentContext } from './types';

/**
 * Wrap a single comment line's text to fit within the specified width.
 * Returns an array of wrapped lines (just the text portions, without prefixes).
 */
export function wrapText(text: string, maxWidth: number): string[] {
  if (maxWidth <= 0) {
    return [text];
  }

  if (text.length <= maxWidth) {
    return [text];
  }

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!currentLine) {
      currentLine = word;
    } else if (currentLine.length + 1 + word.length <= maxWidth) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Given a comment's text content and its context, produce the fully-prefixed wrapped lines.
 */
export function wrapCommentText(text: string, ctx: CommentContext): string[] {
  const wrapped = wrapText(text, ctx.textWidth);
  return wrapped.map((line) => ctx.continuationPrefix + line);
}

/**
 * Extract the text portion of a comment line (strip the prefix).
 */
export function extractCommentText(line: string, ctx: CommentContext): string {
  return line.slice(ctx.continuationPrefix.length);
}
