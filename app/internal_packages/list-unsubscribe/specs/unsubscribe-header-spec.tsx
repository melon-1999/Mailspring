import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { UnsubscribeHeader } from '../lib/unsubscribe-header';
import {
  isUnsubscribed,
  markUnsubscribed,
  UNSUBSCRIBED_SENDERS_STORAGE_KEY,
} from '../lib/unsubscribed-senders';

const { shell } = require('electron');
const { dialog } = require('@electron/remote');

const render = (method: 'web' | 'one-click' = 'web') => {
  const container = document.createElement('div');
  ReactDOM.render(
    <UnsubscribeHeader
      option={{ type: 'https', uri: 'https://example.com/u' }}
      method={method}
      sender="HBO"
      senderEmail="news@hbomax.com"
    />,
    container
  );
  return container;
};
const renderLink = () => render().querySelector('.unsubscribe-action') as HTMLElement;

describe('UnsubscribeHeader', function () {
  beforeEach(function () {
    spyOn(shell, 'openExternal');
    window.localStorage.removeItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY);
  });
  afterEach(function () {
    window.localStorage.removeItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY);
  });

  it('asks before unsubscribing and does nothing when cancelled', function () {
    spyOn(dialog, 'showMessageBoxSync').andReturn(0);

    ReactTestUtils.Simulate.click(renderLink());

    expect(dialog.showMessageBoxSync).toHaveBeenCalled();
    expect(shell.openExternal).not.toHaveBeenCalled();
  });

  it('unsubscribes once confirmed', function () {
    spyOn(dialog, 'showMessageBoxSync').andReturn(1);

    ReactTestUtils.Simulate.click(renderLink());

    expect(shell.openExternal).toHaveBeenCalledWith('https://example.com/u');
  });

  it('remembers a one-click unsubscribe for the sender', async function () {
    spyOn(dialog, 'showMessageBoxSync').andReturn(1);
    spyOn(window, 'fetch').andReturn(Promise.resolve({ ok: true, status: 200 } as Response));
    const container = render('one-click');

    ReactTestUtils.Simulate.click(container.querySelector('.unsubscribe-action'));
    await Promise.resolve();
    await Promise.resolve();

    expect(isUnsubscribed('news@hbomax.com')).toBe(true);
    expect(container.querySelector('.unsubscribe-success')).not.toBe(null);
  });

  it('shows a remembered sender as unsubscribed instead of offering the link', function () {
    markUnsubscribed('news@hbomax.com');
    const container = render('one-click');

    expect(container.querySelector('.unsubscribe-success')).not.toBe(null);
    expect(container.querySelector('a.unsubscribe-action')).toBe(null);
  });
});
