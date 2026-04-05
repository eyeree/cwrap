import * as assert from 'assert';
import { detectComment } from '../../commentDetector';
import { LanguageConfig } from '../../types';

const jsLang: LanguageConfig = {
  lineComment: '//',
  blockCommentStart: '/*',
  blockCommentEnd: '*/',
};

const pyLang: LanguageConfig = {
  lineComment: '#',
};

suite('Comment Detector Tests', () => {
  suite('line comments', () => {
    test('detect // comment', () => {
      const ctx = detectComment('  // hello world', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'line');
      assert.strictEqual(ctx.indent, '  ');
      assert.strictEqual(ctx.continuationPrefix, '  // ');
    });

    test('detect # comment', () => {
      const ctx = detectComment('# hello world', pyLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'line');
      assert.strictEqual(ctx.continuationPrefix, '# ');
    });
  });

  suite('doc comments', () => {
    test('detect /** as blockOpen', () => {
      const ctx = detectComment('  /**', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockOpen');
      assert.strictEqual(ctx.indent, '  ');
    });

    test('detect /** with text as blockOpen', () => {
      const ctx = detectComment('  /** Some description', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockOpen');
    });

    test('detect " * text" as blockBody', () => {
      const ctx = detectComment('   * This is body text', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockBody');
      assert.strictEqual(ctx.continuationPrefix, '   * ');
    });

    test('detect " */" as blockClose', () => {
      const ctx = detectComment('   */', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockClose');
    });

    test('block body should not match closing "*/"', () => {
      const ctx = detectComment('   */', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockClose');
      assert.notStrictEqual(ctx.kind, 'blockBody');
    });

    test('detect /* (non-doc) as blockOpen', () => {
      const ctx = detectComment('  /* regular block', jsLang, 80);
      assert.ok(ctx);
      assert.strictEqual(ctx.kind, 'blockOpen');
    });
  });
});
