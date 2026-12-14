// Settings for whoever runs the site. Nothing else needs editing to go live.

export const GITHUB_URL = 'https://github.com/SOLLBAI/Ortres';

// Install by command, one tab each (from docs/user/install.md in the Ortres repo). `os` is shown on the right,
// `sh` is the prompt drawn before each line (never copied), and Copy copies every line.
const RAW = 'https://raw.githubusercontent.com/SOLLBAI/Ortres/main/scripts';
export const INSTALL = {
  curl: { os: 'macOS · Linux',     sh: '$', lines: [`curl -fsSL ${RAW}/install.sh | sh`, 't3'] },
  ps1:  { os: 'Windows',           sh: '>', lines: [`irm ${RAW}/install.ps1 | iex`, 't3'] },
  npx:  { os: 'Any OS · Node.js',  sh: '$', lines: ['npx ortres@latest'] },
};

// The download button, per visitor OS. '#' means "no link yet": the button then does nothing.
export const DOWNLOADS = {
  win:   { name: 'Windows', tab: 'ps1',  url: 'https://github.com/SOLLBAI/Ortres/releases/download/v0.1.4-beta.1/Ortres-0.1.4-beta.1-x64.exe' },
  mac:   { name: 'macOS',   tab: 'curl', url: '#' },
  linux: { name: 'Linux',   tab: 'curl', url: '#' },
};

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
