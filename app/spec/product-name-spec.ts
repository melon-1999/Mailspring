import { PRODUCT_NAME, withProductName as withName } from '../src/product-name';
import { localized } from '../src/intl';

// The app's own name is upstream's for now, so the replacement is exercised with another.
const withProductName = (text: string) => withName(text, 'Postbox');

describe('product name in texts', () => {
  it('replaces the upstream name', () => {
    expect(withProductName('Mailspring could not save. Restart Mailspring.')).toEqual(
      'Postbox could not save. Restart Postbox.'
    );
    expect(withProductName("Mailspring's cache")).toEqual("Postbox's cache");
    expect(withProductName('Mailspring-Einstellungen öffnen')).toEqual(
      'Postbox-Einstellungen öffnen'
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
    expect(withProductName('Mailspring Product')).toEqual('Postbox Product');
  });

  it("is applied by localized() with the app's name, but not to the values filled in", () => {
    expect(localized('About Mailspring')).toEqual(`About ${PRODUCT_NAME}`);
    expect(localized('Open %@', 'Mailspring.log')).toEqual('Open Mailspring.log');
  });
});
