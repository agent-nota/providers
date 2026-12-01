import { describe, expect, it } from 'vitest';
import { highlightCode } from './highlight';

describe('highlightCode', () => {
  it('renders line numbers when requested', async () => {
    const html = await highlightCode('{\n  "id": "openai"\n}', 'json', { lineNumbers: true });

    expect(html).toContain('class="line-number"');
    expect(html).toContain('>1</span>');
    expect(html).toContain('>2</span>');
  });

  it('omits line numbers by default', async () => {
    const html = await highlightCode('{\n  "id": "openai"\n}', 'json');

    expect(html).not.toContain('line-number');
  });
});
