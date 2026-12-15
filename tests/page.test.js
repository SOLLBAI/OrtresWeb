import { describe, expect, it } from 'vitest';
import { Page } from '../src/components/Page.js';

const html = Page();

describe('page', () => {
  it('has every element the scripts look up by id', () => {
    const ids = ['c', 'glow', 'flash', 'skip', 'live', 'tw', 'dl', 'dlbtn', 'dlcmd', 'dlcopy', 'rel-tabs', 'rel-meta', 'rel-ver', 'rel-info', 'rel-grid', 'vOcean', 'vFoot', 'replay'];
    for (const id of ids) expect(html, `#${id}`).toContain(`id="${id}"`);
  });

  it('has one tab per install method, and every OS opens on one of them', async () => {
    const { INSTALL, OS_TAB } = await import('../src/config.js');
    for (const k of Object.keys(INSTALL)) expect(html).toContain(`data-tab="${k}"`);
    for (const tab of Object.values(OS_TAB)) expect(INSTALL).toHaveProperty(tab);
  });

  it('keeps section links pointing at real sections', () => {
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) expect(html, `#${id}`).toContain(`id="${id}"`);
  });

  it('points the hero Download button to #get with a platform-neutral label', () => {
    expect(html).toMatch(/id="dlbtn" href="#get"/);
    expect(html).toContain('<span>Download</span></a>');
    expect(html).not.toContain('Download for Windows');
    expect(html).not.toContain('href="#dl"');
  });

  it('pre-renders Windows, macOS, and Linux fallback downloads in #get', () => {
    expect(html).toContain('.exe');
    expect(html).toContain('.dmg');
    expect(html).toContain('.AppImage');
    expect(html).toContain('.deb');
  });

  it('points Read the docs and Docs links to ./docs/', () => {
    expect(html).toContain('<a class="btn ghost" href="./docs/">Read the docs');
    expect(html).toContain('<a href="./docs/">Docs</a>');
    const docsMatches = html.match(/href="\.\/docs\/"/g) || [];
    expect(docsMatches.length).toBeGreaterThanOrEqual(3);
  });

  it('renders the loading spinner inside the intro overlay', () => {
    expect(html).toContain('class="prep" role="status"');
    expect(html).toContain('class="prep-spin"');
  });
});
