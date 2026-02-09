/**
 * Tests for attribution-handler.js
 *
 * Tests cover:
 * - processAttributionForCursor removes Co-Authored-By lines
 * - shouldSkipStatusline returns true for cursor runtime
 */

const { processAttributionForCursor, shouldSkipStatusline } = require('../attribution-handler');

describe('processAttributionForCursor', () => {
  test('removes single Co-Authored-By line', () => {
    const content = `Some content here.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>`;

    const result = processAttributionForCursor(content);

    expect(result).toBe('Some content here.');
  });

  test('removes first Co-Authored-By line with preceding blank', () => {
    const content = `Some content here.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
Co-Authored-By: Another Author <author@example.com>`;

    const result = processAttributionForCursor(content);

    // The pattern from install.js removes blank + first attribution
    // Subsequent lines without blank prefix remain (edge case, rare in practice)
    expect(result).toContain('Some content here.');
    expect(result).not.toContain('Claude Sonnet 4.5');
  });

  test('leaves content unchanged when no Co-Authored-By lines', () => {
    const content = 'Some content without attribution';

    const result = processAttributionForCursor(content);

    expect(result).toBe(content);
  });

  test('removes Co-Authored-By with different casing', () => {
    const content = `Content here.

Co-authored-by: Someone <someone@example.com>`;

    const result = processAttributionForCursor(content);

    expect(result).toBe('Content here.');
  });

  test('preserves other content structure', () => {
    const content = `# Title

Some content here.

More content.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>`;

    const result = processAttributionForCursor(content);

    expect(result).toBe(`# Title

Some content here.

More content.`);
  });

  test('handles empty content', () => {
    const result = processAttributionForCursor('');
    expect(result).toBe('');
  });

  test('handles null content', () => {
    const result = processAttributionForCursor(null);
    expect(result).toBe(null);
  });

  test('handles undefined content', () => {
    const result = processAttributionForCursor(undefined);
    expect(result).toBe(undefined);
  });

  test('removes Co-Authored-By in middle of content', () => {
    const content = `First part.

Co-Authored-By: Someone <someone@example.com>

Second part.`;

    const result = processAttributionForCursor(content);

    // Should remove the attribution and its preceding blank line
    // The blank line after attribution is preserved
    expect(result).toBe(`First part.

Second part.`);
  });

  test('handles content with only Co-Authored-By (no preceding blank)', () => {
    const content = `Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>`;

    const result = processAttributionForCursor(content);

    // Without a blank line prefix, this pattern doesn't match
    // This is consistent with install.js behavior
    expect(result).toBe(content);
  });
});

describe('shouldSkipStatusline', () => {
  test('returns true for cursor runtime', () => {
    expect(shouldSkipStatusline('cursor')).toBe(true);
  });

  test('returns false for claude runtime', () => {
    expect(shouldSkipStatusline('claude')).toBe(false);
  });

  test('returns false for opencode runtime', () => {
    expect(shouldSkipStatusline('opencode')).toBe(false);
  });

  test('returns false for gemini runtime', () => {
    expect(shouldSkipStatusline('gemini')).toBe(false);
  });

  test('returns false for unknown runtime', () => {
    expect(shouldSkipStatusline('unknown')).toBe(false);
  });

  test('returns false for empty string', () => {
    expect(shouldSkipStatusline('')).toBe(false);
  });

  test('returns false for null', () => {
    expect(shouldSkipStatusline(null)).toBe(false);
  });

  test('returns false for undefined', () => {
    expect(shouldSkipStatusline(undefined)).toBe(false);
  });
});
