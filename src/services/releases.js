// GitHub Releases helper: detects visitor OS, classifies installer assets into Windows / macOS / Linux,
// separates the latest stable and beta releases, and caches live API responses in sessionStorage.
// Pure at import time so vite.config.js can render static HTML in Node.

const SKIP_RE = /\.(yml|yaml|blockmap|sha256|sha512|sig|asc|txt|json)$/i;

/** Returns 'mac', 'linux', or 'win' from a navigator-like object. */
export function detectOS(nav = globalThis.navigator) {
  const pf = (nav?.userAgentData?.platform || nav?.platform || nav?.userAgent || '').toLowerCase();
  if (/mac|iphone|ipad/.test(pf)) return 'mac';
  if (/linux|android|x11|cros/.test(pf)) return 'linux';
  return 'win';
}

/** Formats a byte count as a compact MB/KB string (e.g. '213 MB'). */
export function formatSize(bytes) {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${Math.round(mb)} MB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Formats an ISO timestamp into a short English date (e.g. 'Dec 14, 2026'). */
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function detectArch(lower) {
  if (/(arm64|aarch64)/.test(lower)) return 'arm64';
  if (/(x86_64|x64|amd64)/.test(lower)) return 'x64';
  if (/universal/.test(lower)) return 'universal';
  return '';
}

const archTag = (arch) => (arch === 'arm64' ? 'ARM64' : arch === 'x64' ? 'x64' : arch === 'universal' ? 'Universal' : '');

/** Classifies a single GitHub release asset into { os, label, arch, ext, size, url, name, priority } or null. */
export function classifyAsset(asset) {
  const name = asset?.name || '';
  const url = asset?.browser_download_url || '';
  if (!name || !url || SKIP_RE.test(name)) return null;

  const lower = name.toLowerCase();
  const arch = detectArch(lower);
  const tag = archTag(arch);
  let os = null;
  let ext = '';
  let label = '';
  let priority = 9;

  if (lower.endsWith('.exe') || lower.endsWith('.msi')) {
    os = 'win';
    ext = lower.endsWith('.msi') ? '.msi' : '.exe';
    label = tag ? `Windows Installer (${tag})` : 'Windows Installer';
    priority = 1;
  } else if (lower.endsWith('.dmg')) {
    os = 'mac';
    ext = '.dmg';
    label = arch === 'arm64' ? 'Apple Silicon' : arch === 'x64' ? 'Intel' : arch === 'universal' ? 'Universal' : 'macOS';
    priority = 1;
  } else if (lower.endsWith('.appimage')) {
    os = 'linux';
    ext = '.AppImage';
    label = tag ? `AppImage (${tag})` : 'AppImage';
    priority = 1;
  } else if (lower.endsWith('.deb')) {
    os = 'linux';
    ext = '.deb';
    label = tag ? `Debian / Ubuntu (${tag})` : 'Debian / Ubuntu';
    priority = 2;
  } else if (lower.endsWith('.rpm')) {
    os = 'linux';
    ext = '.rpm';
    label = tag ? `Fedora / RHEL (${tag})` : 'Fedora / RHEL';
    priority = 3;
  } else if (lower.endsWith('.tar.gz') || lower.endsWith('.tar.xz')) {
    os = 'linux';
    ext = lower.endsWith('.tar.xz') ? '.tar.xz' : '.tar.gz';
    label = tag ? `Tarball (${tag})` : 'Tarball';
    priority = 4;
  } else if (lower.endsWith('.zip')) {
    ext = '.zip';
    priority = 2;
    if (/win/.test(lower)) {
      os = 'win';
      label = tag ? `Windows (${tag})` : 'Windows Archive';
    } else if (/linux/.test(lower)) {
      os = 'linux';
      label = tag ? `Archive (${tag})` : 'Archive';
    } else {
      os = 'mac';
      label = arch === 'arm64' ? 'Apple Silicon · ZIP' : arch === 'x64' ? 'Intel · ZIP' : 'Archive · ZIP';
    }
  } else {
    return null;
  }

  return { os, label, arch, ext, size: asset.size || 0, url, name, priority };
}

function compareAssets(a, b) {
  if (a.priority !== b.priority) return a.priority - b.priority;
  const rank = (x) => (x.arch === 'arm64' ? 0 : x.arch === 'universal' ? 1 : x.arch === 'x64' ? 2 : 3);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  return a.name.localeCompare(b.name);
}

function normalizeRelease(raw) {
  if (!raw) return null;
  const platforms = { win: [], mac: [], linux: [] };
  for (const asset of raw.assets || []) {
    const info = classifyAsset(asset);
    if (info) platforms[info.os].push(info);
  }
  platforms.win.sort(compareAssets);
  platforms.mac.sort(compareAssets);
  platforms.linux.sort(compareAssets);
  return {
    tag: raw.tag_name,
    name: raw.name || raw.tag_name,
    prerelease: !!raw.prerelease,
    publishedAt: raw.published_at || '',
    htmlUrl: raw.html_url || '',
    platforms,
  };
}

/** Splits a GitHub releases API list into non-draft stable and beta lists (newest first). */
export function parseReleases(rawList) {
  const list = Array.isArray(rawList) ? rawList.filter((r) => r && !r.draft) : [];
  const stableList = list.filter((r) => !r.prerelease).map(normalizeRelease);
  const betaList = list.filter((r) => !!r.prerelease).map(normalizeRelease);
  return {
    stable: stableList[0] ?? null,
    beta: betaList[0] ?? null,
    channels: { stable: stableList, beta: betaList },
  };
}

const readCache = (key, ttlMs) => {
  try {
    const raw = globalThis.sessionStorage?.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (entry && typeof entry.ts === 'number' && Date.now() - entry.ts < ttlMs && entry.data) {
      return entry.data;
    }
  } catch { /* storage unavailable or corrupt */ }
  return null;
};

const writeCache = (key, data) => {
  try {
    globalThis.sessionStorage?.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch { /* storage unavailable or full */ }
};

/**
 * Fetches live GitHub releases for `repo` (cached in sessionStorage for `ttlMs`).
 * Returns `{ stable, beta, source: 'github' }` or `null` if unavailable.
 */
export async function fetchReleases(repo, { ttlMs = 10 * 60 * 1000, fetchImpl = globalThis.fetch } = {}) {
  const key = `ortres-releases-v2:${repo}`;
  const cached = readCache(key, ttlMs);
  if (cached) return { ...cached, source: 'github' };
  if (typeof fetchImpl !== 'function') return null;

  try {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/releases?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const parsed = parseReleases(json);
    writeCache(key, parsed);
    return { ...parsed, source: 'github' };
  } catch {
    return null;
  }
}
