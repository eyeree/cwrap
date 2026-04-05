import { LanguageConfig, CommentContext } from './types';

/**
 * Detect whether a line is a comment and extract its structure.
 * Returns undefined if the line is not a comment.
 */
export function detectComment(
  line: string,
  langConfig: LanguageConfig,
  wrapColumn: number
): CommentContext | undefined {
  // Try block comment first so "/** text" is detected as blockOpen, not a line comment
  if (langConfig.blockCommentStart && langConfig.blockCommentEnd) {
    const result = detectBlockCommentLine(
      line,
      langConfig.blockCommentStart,
      langConfig.blockCommentEnd,
      wrapColumn
    );
    if (result) {
      return result;
    }
  }

  // Try line comment (e.g. "// ", "# ")
  if (langConfig.lineComment) {
    const result = detectLineComment(line, langConfig.lineComment, wrapColumn);
    if (result) {
      return result;
    }
  }

  return undefined;
}

function detectLineComment(
  line: string,
  marker: string,
  wrapColumn: number
): CommentContext | undefined {
  const escaped = escapeRegex(marker);
  const regex = new RegExp(`^(\\s*)(${escaped})(\\s?)`);
  const match = line.match(regex);

  if (!match) {
    return undefined;
  }

  const indent = match[1];
  const commentMarker = match[2];
  const space = match[3] || ' ';
  const continuationPrefix = indent + commentMarker + space;

  return {
    kind: 'line',
    prefix: commentMarker + space,
    indent,
    continuationPrefix,
    textWidth: wrapColumn - continuationPrefix.length,
  };
}

function detectBlockCommentLine(
  line: string,
  blockStart: string,
  blockEnd: string,
  wrapColumn: number
): CommentContext | undefined {
  const escapedStart = escapeRegex(blockStart);
  const escapedEnd = escapeRegex(blockEnd);

  // Match closing line: "  */" or "  */" with possible leading whitespace
  // Must check before continuation since " */" would also match " * "
  const closeRegex = new RegExp(`^(\\s*)${escapedEnd}\\s*$`);
  const closeMatch = line.match(closeRegex);
  if (closeMatch) {
    const indent = closeMatch[1];
    return {
      kind: 'blockClose',
      prefix: blockEnd,
      indent,
      continuationPrefix: indent + blockEnd,
      textWidth: 0,
    };
  }

  // Match block comment opening line: "  /*" or "  /**" (with optional text after)
  const openRegex = new RegExp(`^(\\s*)(${escapedStart}\\*?)\\s?`);
  const openMatch = line.match(openRegex);
  if (openMatch) {
    const indent = openMatch[1];
    const marker = openMatch[2];
    const continuationPrefix = indent + ' ' + '* ';
    return {
      kind: 'blockOpen',
      prefix: marker + ' ',
      indent,
      continuationPrefix,
      textWidth: wrapColumn - continuationPrefix.length,
    };
  }

  // Match block comment continuation: " * text" (leading whitespace + "*" + space)
  const contRegex = /^(\s+)\*(\s?)(?!\/)/;
  const contMatch = line.match(contRegex);
  if (contMatch) {
    const indent = contMatch[1];
    const continuationPrefix = indent + '* ';
    return {
      kind: 'blockBody',
      prefix: '* ',
      indent,
      continuationPrefix,
      textWidth: wrapColumn - continuationPrefix.length,
    };
  }

  return undefined;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
