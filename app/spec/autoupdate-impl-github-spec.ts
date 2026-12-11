import { isNewerVersion, updateFromRelease } from '../src/browser/autoupdate-impl-github';

const mac = { version: '2.0.1', platform: 'darwin', arch: 'arm64' };
const asset = (name: string) => ({
  name,
  browser_download_url: `https://github.com/melon-1999/Mailspring/releases/download/x/${name}`,
});

describe('GitHub release updates', () => {
  describe('isNewerVersion', () => {
    it('orders this fork counter after the upstream version it builds on', () => {
      expect(isNewerVersion('2.0.1-m.1', '2.0.1')).toBe(true);
      expect(isNewerVersion('2.0.1-m.2', '2.0.1-m.1')).toBe(true);
      expect(isNewerVersion('v2.0.2', '2.0.1-m.9')).toBe(true);
      expect(isNewerVersion('2.0.1-m.10', '2.0.1-m.9')).toBe(true);
    });

    it('is false for the same or an older version', () => {
      expect(isNewerVersion('2.0.1', '2.0.1')).toBe(false);
      expect(isNewerVersion('2.0.1-m.1', '2.0.1-m.1')).toBe(false);
      expect(isNewerVersion('2.0.0', '2.0.1')).toBe(false);
      expect(isNewerVersion('1.9.9-m.5', '2.0.1')).toBe(false);
    });

    it('treats a commit suffix as no counter', () => {
      expect(isNewerVersion('2.0.1', '2.0.1-abc1234')).toBe(false);
      expect(isNewerVersion('2.0.1-m.1', '2.0.1-abc1234')).toBe(true);
    });

    it('is false when a version cannot be read', () => {
      expect(isNewerVersion('nightly', '2.0.1')).toBe(false);
      expect(isNewerVersion('2.0.2', '')).toBe(false);
    });
  });

  describe('updateFromRelease', () => {
    it('offers nothing when the latest release is not newer', () => {
      const release = { tag_name: '2.0.1', html_url: 'https://github.com/r', assets: [] };
      expect(updateFromRelease(release, mac)).toBe(null);
    });

    it('picks the installer for this CPU', () => {
      const release = {
        tag_name: 'v2.0.1-m.1',
        html_url: 'https://github.com/r',
        assets: [asset('Mailspring-x64.dmg'), asset('Mailspring-arm64.dmg'), asset('Mailspring.exe')],
      };
      expect(updateFromRelease(release, mac)).toEqual({
        url: asset('Mailspring-arm64.dmg').browser_download_url,
        version: '2.0.1-m.1',
      });
    });

    it('takes the only installer of the platform when its name has no CPU', () => {
      const release = {
        tag_name: '2.0.2',
        html_url: 'https://github.com/r',
        assets: [asset('Mailspring.dmg'), asset('Mailspring.exe')],
      };
      expect(updateFromRelease(release, mac).url).toEqual(asset('Mailspring.dmg').browser_download_url);
    });

    it('sends the user to the release page when no installer clearly fits', () => {
      const ambiguous = {
        tag_name: '2.0.2',
        html_url: 'https://github.com/r',
        assets: [asset('one.dmg'), asset('two.dmg')],
      };
      expect(updateFromRelease(ambiguous, mac).url).toEqual('https://github.com/r');
      const none = { tag_name: '2.0.2', html_url: 'https://github.com/r', assets: [] };
      expect(updateFromRelease(none, mac).url).toEqual('https://github.com/r');
    });
  });
});
