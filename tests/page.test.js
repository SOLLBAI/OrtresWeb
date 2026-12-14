import { describe, expect, it } from 'vitest';
import { Page } from '../src/components/Page.js';

const html = Page();

describe('page', () => {
  it('has every element the scripts look up by id', () => {
    const ids = ['c', 'glow', 'flash', 'skip', 'live', 'tw', 'dl', 'dlbtn', 'dlcmd', 'dlcopy', 'vOcean', 'vFoot', 'replay'];
    for (const id of ids) expect(html, `#${id}`).toContain(`id="${id}"`);
  });

  it('has one tab per install method, and every OS opens on one of them', async () => {
    const { DOWNLOADS, INSTALL } = await import('../src/config.js');
    for (const k of Object.keys(INSTALL)) expect(html).toContain(`data-tab="${k}"`);
    for (const d of Object.values(DOWNLOADS)) expect(INSTALL).toHaveProperty(d.tab);
  });

  it('keeps section links pointing at real sections', () => {
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) expect(html, `#${id}`).toContain(`id="${id}"`);
  });

  it('targets #top instead of #dl so download links land on Overview', () => {
    expect(html).not.toContain('href="#dl"');
  });
});
