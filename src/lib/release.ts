// SPDX-License-Identifier: AGPL-3.0-or-later

// The latest Drusite release, read from GitHub's API when the site is built. Release files have
// the version in their names (Drusite-1.3.2-macos-universal.dmg), so there's no fixed
// "latest" address for each one: the site links to the files themselves, and is rebuilt every
// day to pick up a new release. If GitHub can't be reached, the download buttons lead to the
// releases page instead.

export const REPO = 'drusitehq/drusite';
export const RELEASES_URL = `https://github.com/${REPO}/releases/latest`;

export interface Asset {
  name: string;
  url: string;
  size: number;
}

export type AssetKey = 'dmg' | 'exe' | 'appimage' | 'deb' | 'rpm' | 'arch' | 'apk' | 'sums';

export interface Release {
  version: string;
  tag: string;
  date: Date;
  url: string;
  assets: Partial<Record<AssetKey, Asset>>;
}

// Which file is which, by the names the release workflow gives them.
const PATTERNS: Record<AssetKey, RegExp> = {
  dmg: /^Drusite-[\d.]+-macos-universal\.dmg$/,
  exe: /^Drusite-[\d.]+-windows-x64-setup\.exe$/,
  appimage: /^Drusite-[\d.]+-linux-x86_64\.AppImage$/,
  deb: /^drusite_[\d.]+_amd64\.deb$/,
  rpm: /^drusite-[\d.]+\.x86_64\.rpm$/,
  arch: /^drusite-[\d.]+-x86_64\.pkg\.tar\.zst$/,
  apk: /^drusite-[\d.]+-arm64\.apk$/,
  sums: /^SHA256SUMS$/,
};

interface GitHubRelease {
  tag_name: string;
  name: string | null;
  html_url: string;
  published_at: string;
  assets: { name: string; browser_download_url: string; size: number }[];
}

let cached: Promise<Release | null> | undefined;

export function latestRelease(): Promise<Release | null> {
  cached ??= fetchLatest();
  return cached;
}

async function ask<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'drusite.dev-build',
  };
  // In GitHub Actions the workflow passes its token, for a higher rate limit.
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

let counted: Promise<number> | undefined;

/** How many stars the app's repository has, or 0 if GitHub can't be reached. */
export function starCount(): Promise<number> {
  counted ??= ask<{ stargazers_count: number }>('').then(
    (r) => r.stargazers_count,
    (e) => {
      console.warn(`[release] Couldn't read the number of stars; leaving it out. ${e}`);
      return 0;
    },
  );
  return counted;
}

async function fetchLatest(): Promise<Release | null> {
  try {
    const r = await ask<GitHubRelease>('/releases/latest');
    const assets: Release['assets'] = {};
    for (const a of r.assets) {
      for (const [key, re] of Object.entries(PATTERNS) as [AssetKey, RegExp][]) {
        if (re.test(a.name)) assets[key] = { name: a.name, url: a.browser_download_url, size: a.size };
      }
    }
    return {
      version: r.tag_name.replace(/^v/, ''),
      tag: r.tag_name,
      date: new Date(r.published_at),
      url: r.html_url,
      assets,
    };
  } catch (e) {
    console.warn(`[release] Couldn't read the latest release; linking the releases page instead. ${e}`);
    return null;
  }
}

export function formatSize(bytes: number): string {
  return `${Math.round(bytes / 1_000_000)} MB`;
}
