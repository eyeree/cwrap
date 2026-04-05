export interface LanguageConfig {
  lineComment?: string;
  blockCommentStart?: string;
  blockCommentEnd?: string;
}

export interface CWrapConfig {
  column: number;
  autoWrap: boolean;
  languages: Record<string, LanguageConfig>;
}

export type CommentKind = 'line' | 'blockOpen' | 'blockBody' | 'blockClose';

export interface CommentContext {
  /** What kind of comment line this is */
  kind: CommentKind;
  /** The comment prefix/marker for the current line (e.g. "// ", "# ", " * ") */
  prefix: string;
  /** The indentation before the comment marker */
  indent: string;
  /** The full prefix to prepend to wrapped lines: indent + comment marker + space */
  continuationPrefix: string;
  /** Available width for comment text after the prefix */
  textWidth: number;
}
