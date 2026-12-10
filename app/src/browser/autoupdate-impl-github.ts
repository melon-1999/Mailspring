import https from 'https';
import AutoupdateImplBase from './autoupdate-impl-base';

interface GitHubAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

const INSTALLER_EXTENSIONS: { [platform: string]: string[] } = {
  darwin: ['.dmg', '.zip'],
  win32: ['.exe'],
  linux: ['.AppImage', '.deb', '.rpm'],
};

// Versions are the upstream version this build contains plus this fork's own counter:
// 2.0.1 < 2.0.1-m.1 < 2.0.1-m.2 < 2.0.2. Any other suffix (a commit hash) counts as no
// counter.
function parseVersion(version: string): number[] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-m\.(\d+))?/.exec(version.trim());
  if (!match) return null;
  return [1, 2, 3, 4].map((i) => Number(match[i] || 0));
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

// A release carries one installer per platform and sometimes per CPU. Without a file that
// clearly belongs to this machine, the release page is the download target, so nobody is
// handed a build for another CPU.
function installerURL(release: GitHubRelease, platform: string, arch: string): string | null {
  const assets = release.assets || [];
  for (const extension of INSTALLER_EXTENSIONS[platform] || []) {
    const matching = assets.filter((a) => a.name.endsWith(extension));
    const forArch = matching.filter((a) => a.name.toLowerCase().includes(arch.toLowerCase()));
    if (forArch.length === 1) return forArch[0].browser_download_url;
    if (matching.length === 1) return matching[0].browser_download_url;
    if (matching.length > 1) return null;
  }
  return null;
}

export function updateFromRelease(
  release: GitHubRelease,
  { version, platform, arch }: { version: string; platform: string; arch: string }
): { url: string; version: string } | null {
  if (!release.tag_name || !isNewerVersion(release.tag_name, version)) {
    return null;
  }
  const url = installerURL(release, platform, arch) || release.html_url;
  if (!url) return null;
  return { url, version: release.tag_name.replace(/^v/, '') };
}

// Shows that a newer release exists and opens its download; it does not install. Installing
// in place needs builds signed with a Developer ID (Squirrel.Mac) or Squirrel.Windows
// packages, which this fork's releases do not have.
export default class AutoupdateImplGitHub extends AutoupdateImplBase {
  constructor(private currentVersion: string) {
    super();
  }

  manuallyQueryUpdateServer(successCallback: (update: any) => void) {
    const { hostname, pathname } = new URL(this.feedURL);
    https
      .get(
        {
          host: hostname,
          path: pathname,
          // GitHub rejects API requests that carry no User-Agent.
          headers: { 'User-Agent': 'update-check', Accept: 'application/vnd.github+json' },
        },
        (res) => {
          // 404: the repository has no published release yet.
          if (res.statusCode === 404) {
            res.resume();
            successCallback(false);
            return;
          }
          if (res.statusCode !== 200) {
            res.resume();
            this.emitError(new Error(`GitHub returned status ${res.statusCode}`));
            return;
          }
          let data = '';
          res.on('error', this.emitError);
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => {
            let update = null;
            try {
              update = updateFromRelease(JSON.parse(data), {
                version: this.currentVersion,
                platform: process.platform,
                arch: process.arch,
              });
            } catch (err) {
              this.emitError(err);
              return;
            }
            successCallback(update || false);
          });
        }
      )
      .on('error', this.emitError);
  }
}
