import { describe, expect, it } from 'vitest';
import { Page } from '../src/components/Page.js';

const html = Page();

describe('page', () => {
  it('has every element the scripts look up by id', () => {
    const ids = ['c', 'glow', 'flash', 'skip', 'live', 'tw', 'dl', 'dlbtn', 'dlcmd', 'dlcopy', 'vOcean', 'vFoot', 'replay'];
    for (const id of ids) expect(html, `#${id}`).toContain(`id="${id}"`);
  });

  it('has one tab per download in config.js', async () => {
    const { DOWNLOADS } = await import('../src/config.js');
    for (const os of Object.keys(DOWNLOADS)) expect(html).toContain(`data-os="${os}"`);
  });

  it('keeps section links pointing at real sections', () => {
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) expect(html, `#${id}`).toContain(`id="${id}"`);
  });
});
