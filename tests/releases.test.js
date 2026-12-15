import { describe, expect, it } from 'vitest';
import { classifyAsset, detectOS, formatSize, parseReleases } from '../src/services/releases.js';
import { FALLBACK_RELEASES } from '../src/config.js';

const asset = (name, size = 100 * 1024 * 1024) => ({
  name,
  size,
  browser_download_url: `https://example.com/${name}`,
});

describe('classifyAsset', () => {
  it('classifies real Ortres release assets into win, mac, and linux', () => {
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-x64.exe'))).toMatchObject({ os: 'win', ext: '.exe', arch: 'x64' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-arm64.dmg'))).toMatchObject({ os: 'mac', ext: '.dmg', arch: 'arm64', label: 'Apple Silicon' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-x64.dmg'))).toMatchObject({ os: 'mac', ext: '.dmg', arch: 'x64', label: 'Intel' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-arm64.zip'))).toMatchObject({ os: 'mac', ext: '.zip', arch: 'arm64' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-x86_64.AppImage'))).toMatchObject({ os: 'linux', ext: '.AppImage', arch: 'x64' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-amd64.deb'))).toMatchObject({ os: 'linux', ext: '.deb', arch: 'x64' });
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-arm64.deb'))).toMatchObject({ os: 'linux', ext: '.deb', arch: 'arm64' });
  });

  it('skips metadata and checksum files', () => {
    expect(classifyAsset(asset('latest.yml'))).toBeNull();
    expect(classifyAsset(asset('Ortres-0.1.4-beta.1-x64.exe.blockmap'))).toBeNull();
    expect(classifyAsset(asset('SHA256SUMS.txt'))).toBeNull();
  });
});

describe('parseReleases', () => {
  it('handles beta-only releases like FALLBACK_RELEASES', () => {
    const parsed = parseReleases(FALLBACK_RELEASES);
    expect(parsed.stable).toBeNull();
    expect(parsed.beta?.tag).toBe('v0.1.4-beta.1');
    expect(parsed.beta?.platforms.win.length).toBe(1);
    expect(parsed.beta?.platforms.mac.length).toBe(4);
    expect(parsed.beta?.platforms.linux.length).toBe(4);
    expect(parsed.beta?.platforms.mac[0].arch).toBe('arm64');
  });

  it('picks newest non-draft stable and beta releases', () => {
    const parsed = parseReleases([
      { tag_name: 'v2.0.0-draft', draft: true, prerelease: false, assets: [] },
      { tag_name: 'v1.2.0-beta.1', draft: false, prerelease: true, assets: [asset('Ortres-1.2.0-beta.1-x64.exe')] },
      { tag_name: 'v1.1.0', draft: false, prerelease: false, assets: [asset('Ortres-1.1.0-arm64.dmg')] },
      { tag_name: 'v1.0.0', draft: false, prerelease: false, assets: [asset('Ortres-1.0.0-x64.exe')] },
    ]);
    expect(parsed.stable?.tag).toBe('v1.1.0');
    expect(parsed.beta?.tag).toBe('v1.2.0-beta.1');
    expect(parsed.channels.stable.map((r) => r.tag)).toEqual(['v1.1.0', 'v1.0.0']);
    expect(parsed.channels.beta.map((r) => r.tag)).toEqual(['v1.2.0-beta.1']);
  });
});

describe('detectOS & formatSize', () => {
  it('detects mac, linux, and win', () => {
    expect(detectOS({ platform: 'MacIntel' })).toBe('mac');
    expect(detectOS({ platform: 'Linux x86_64' })).toBe('linux');
    expect(detectOS({ platform: 'Win32' })).toBe('win');
  });

  it('formats sizes compactly', () => {
    expect(formatSize(223621933)).toBe('213 MB');
    expect(formatSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(formatSize(0)).toBe('—');
  });
});
