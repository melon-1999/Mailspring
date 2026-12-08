import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { ThreadListHeaderBar } from '../lib/thread-list-header-bar';

const renderBar = (props: { selectionState: 'none' | 'some' | 'all'; total: number }) => {
  const container = document.createElement('div');
  ReactDOM.render(<ThreadListHeaderBar {...props} />, container);
  return container;
};

describe('ThreadListHeaderBar', function () {
  beforeEach(function () {
    spyOn(AppEnv.commands, 'dispatch');
  });

  it('selects all threads when nothing is selected', function () {
    const bar = renderBar({ selectionState: 'none', total: 3 });
    ReactTestUtils.Simulate.click(bar.querySelector('.select-all-checkbox'));
    expect(AppEnv.commands.dispatch).toHaveBeenCalledWith('multiselect-list:select-all');
  });

  it('clears a partial selection instead of extending it', function () {
    const bar = renderBar({ selectionState: 'some', total: 3 });
    const checkbox = bar.querySelector('.select-all-checkbox');
    expect(checkbox.getAttribute('aria-checked')).toBe('mixed');

    ReactTestUtils.Simulate.click(checkbox);

    expect(AppEnv.commands.dispatch).toHaveBeenCalledWith('multiselect-list:deselect-all');
  });

  it('shows the thread count only when there are threads', function () {
    expect(renderBar({ selectionState: 'none', total: 0 }).querySelector('.thread-count')).toBe(
      null
    );
    expect(
      renderBar({ selectionState: 'none', total: 1200 }).querySelector('.thread-count').textContent
    ).toContain((1200).toLocaleString());
  });
});
