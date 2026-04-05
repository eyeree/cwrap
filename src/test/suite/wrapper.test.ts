import * as assert from 'assert';
import { wrapText, wrapCommentText } from '../../wrapper';
import { CommentContext } from '../../types';

suite('Wrapper Tests', () => {
  test('wrapText should not wrap short text', () => {
    const result = wrapText('hello world', 80);
    assert.deepStrictEqual(result, ['hello world']);
  });

  test('wrapText should wrap long text', () => {
    const text = 'this is a long comment that should be wrapped because it exceeds the maximum width';
    const result = wrapText(text, 40);
    assert.ok(result.length > 1);
    for (const line of result) {
      assert.ok(line.length <= 40, `Line "${line}" exceeds 40 chars`);
    }
  });

  test('wrapText should handle single long word', () => {
    const result = wrapText('superlongwordthatcannotbewrapped', 10);
    assert.deepStrictEqual(result, ['superlongwordthatcannotbewrapped']);
  });

  test('wrapCommentText should apply line comment prefix', () => {
    const ctx: CommentContext = {
      kind: 'line',
      prefix: '// ',
      indent: '  ',
      continuationPrefix: '  // ',
      textWidth: 30,
    };
    const result = wrapCommentText('short text', ctx);
    assert.deepStrictEqual(result, ['  // short text']);
  });

  test('wrapCommentText should apply block body prefix', () => {
    const ctx: CommentContext = {
      kind: 'blockBody',
      prefix: '* ',
      indent: ' ',
      continuationPrefix: ' * ',
      textWidth: 30,
    };
    const result = wrapCommentText('short text', ctx);
    assert.deepStrictEqual(result, [' * short text']);
  });
});
