import AutoUpdateManager from '../src/browser/autoupdate-manager';

describe('AutoUpdateManager', function () {
  beforeEach(function () {
    this.mailspringIdentityId = null;
    this.checkAutomatically = undefined;
    this.specMode = true;
    this.config = {
      set: jasmine.createSpy('config.set'),
      get: (key) => {
        if (key === 'identity.id') {
          return this.mailspringIdentityId;
        }
        if (key === 'env') {
          return 'production';
        }
        if (key === 'core.updates.checkAutomatically') {
          return this.checkAutomatically;
        }
      },
      onDidChange: (key, callback) => {
        return callback();
      },
    };
  });

  it('reads updates from the releases of this fork on GitHub', function () {
    const m = new AutoUpdateManager('3.222.1', this.config, this.specMode);
    spyOn(m, 'setupAutoUpdater');
    expect(m.feedURL).toEqual('https://api.github.com/repos/melon-1999/Mailspring/releases/latest');
  });

  it('does not send the Mailspring ID', function () {
    this.mailspringIdentityId = 'test-mailspring-id';
    const m = new AutoUpdateManager('3.222.1', this.config, this.specMode);
    spyOn(m, 'setupAutoUpdater');
    expect(m.feedURL.includes('test-mailspring-id')).toEqual(false);
  });

  describe('checkAutomatically', function () {
    beforeEach(function () {
      this.m = new AutoUpdateManager('3.222.1', this.config, this.specMode);
      spyOn(this.m, 'check');
    });

    it('checks when the preference is unset or on', function () {
      this.m.checkAutomatically();
      this.checkAutomatically = true;
      this.m.checkAutomatically();
      expect(this.m.check.calls.length).toEqual(2);
    });

    it('does not check when the preference is off', function () {
      this.checkAutomatically = false;
      this.m.checkAutomatically();
      expect(this.m.check).not.toHaveBeenCalled();
    });

    it('does not check again once an update is ready to install', function () {
      this.m.setState('update-available');
      this.m.checkAutomatically();
      expect(this.m.check).not.toHaveBeenCalled();
    });
  });
});
