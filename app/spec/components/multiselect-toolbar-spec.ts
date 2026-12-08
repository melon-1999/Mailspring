import { localized } from 'mailspring-exports';
import { selectionLabel } from '../../src/components/multiselect-toolbar';

describe('MultiselectToolbar selectionLabel', function () {
  it('is empty with nothing selected', function () {
    expect(selectionLabel(0, 'thread')).toBe('');
  });

  it('uses one translated sentence for a single thread or draft', function () {
    expect(selectionLabel(1, 'thread')).toBe(localized('1 thread selected'));
    expect(selectionLabel(1, 'draft')).toBe(localized('1 draft selected'));
  });

  it('puts the formatted count into the plural sentence', function () {
    expect(selectionLabel(1200, 'thread')).toBe(
      localized('%@ threads selected', (1200).toLocaleString())
    );
    expect(selectionLabel(3, 'draft')).toBe(localized('%@ drafts selected', '3'));
  });

  it('falls back to a bare count for other collections', function () {
    expect(selectionLabel(4, 'contact')).toBe(localized('%@ selected', '4'));
  });
});
