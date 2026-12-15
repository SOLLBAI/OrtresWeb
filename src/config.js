// Settings for whoever runs the site. Nothing else needs editing to go live.

export const GITHUB_REPO = 'SOLLBAI/Ortres';
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;

// Install by command, one tab each (from docs/user/install.md in the Ortres repo). `os` is shown on the right,
// `sh` is the prompt drawn before each line (never copied), and Copy copies every line.
const RAW = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/scripts`;
export const INSTALL = {
  curl: { os: 'macOS · Linux',     sh: '$', lines: [`curl -fsSL ${RAW}/install.sh | sh`, 't3'] },
  ps1:  { os: 'Windows',           sh: '>', lines: [`irm ${RAW}/install.ps1 | iex`, 't3'] },
  npx:  { os: 'Any OS · Node.js',  sh: '$', lines: ['npx ortres@latest'] },
};

// Default CLI install tab per visitor OS.
export const OS_TAB = {
  win: 'ps1',
  mac: 'curl',
  linux: 'curl',
};

// Fallback release data rendered into static HTML at build time and kept if GitHub API is offline or rate-limited.
// The live page refreshes this from GitHub Releases (both stable and beta channels) at runtime.
export const FALLBACK_RELEASES = [
  {
    tag_name: 'v0.1.4-beta.1',
    name: 'ortres v0.1.4-beta.1',
    prerelease: true,
    draft: false,
    published_at: '2026-12-14T12:57:59Z',
    html_url: `${GITHUB_URL}/releases/tag/v0.1.4-beta.1`,
    assets: [
      {
        name: 'Ortres-0.1.4-beta.1-x64.exe',
        size: 223621933,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-x64.exe`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-arm64.dmg',
        size: 243905373,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-arm64.dmg`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-x64.dmg',
        size: 249405764,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-x64.dmg`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-arm64.zip',
        size: 235416808,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-arm64.zip`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-x64.zip',
        size: 240953009,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-x64.zip`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-x86_64.AppImage',
        size: 262539262,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-x86_64.AppImage`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-arm64.AppImage',
        size: 253926100,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-arm64.AppImage`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-amd64.deb',
        size: 214950736,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-amd64.deb`,
      },
      {
        name: 'Ortres-0.1.4-beta.1-arm64.deb',
        size: 203415728,
        browser_download_url: `${GITHUB_URL}/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-arm64.deb`,
      },
    ],
  },
];

// The jellyfish clip behind the hero, streamed from Pexels (free licence, edits allowed, no credit required; its CDN
// allows WebGL to read frames). Before going live, save a copy under public/assets/ and point `src` at it.
//   fx, fy  where the jellyfish sits in the frame before the tracker has measured it (0..1)
//   pp      the stretch played back and forth (seconds): both ends are where the jellyfish moves least
//   loop    the old-style loop (rewind + 0.8 s cross-fade), used only when the GPU cannot hold the frame cache
//   mx      how much the brightest channel counts on top of luminance when measuring brightness
// Clip: "A jellyfish glowing in dark water", Magda Ehlers, pexels.com/video/2558530 (21.6 s).
export const JELLY_VIDEO = {
  src: './assets/hero-banner-video.mp4',
  mx: 0, fx: 0.6, fy: 0.45, pp: [4.76, 19.56], loop: [3.4, 19.8],
};
