import { withProductName } from '../src/product-name';
import { localized } from '../src/intl';

describe('product name in texts', () => {
  it('replaces the upstream name', () => {
    expect(withProductName('Mailspring could not save. Restart Mailspring.')).toEqual(
      'M-Mail could not save. Restart M-Mail.'
    );
    expect(withProductName("Mailspring's cache")).toEqual("M-Mail's cache");
    expect(withProductName('Mailspring-Einstellungen öffnen')).toEqual(
      'M-Mail-Einstellungen öffnen'
    );
  });

  it("keeps the names of upstream's account and plans", () => {
    expect(withProductName('Your Mailspring ID is missing required fields')).toEqual(
      'Your Mailspring ID is missing required fields'
    );
    expect(withProductName('Mailspring-ID einrichten')).toEqual('Mailspring-ID einrichten');
    expect(withProductName('Upgrade to Mailspring Pro')).toEqual('Upgrade to Mailspring Pro');
    expect(withProductName('included with Mailspring Basic.')).toEqual(
      'included with Mailspring Basic.'
    );
  });

  it('leaves the name alone inside a longer word', () => {
    expect(withProductName('Mailspring Product')).toEqual('M-Mail Product');
  });

  it('is applied by localized(), but not to the values filled in', () => {
    expect(localized('About Mailspring')).toEqual('About M-Mail');
    expect(localized('Open %@', 'Mailspring.log')).toEqual('Open Mailspring.log');
  });
});
