import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { UnsubscribeHeader } from '../lib/unsubscribe-header';

const { shell } = require('electron');
const { dialog } = require('@electron/remote');

const renderLink = () => {
  const container = document.createElement('div');
  ReactDOM.render(
    <UnsubscribeHeader
      option={{ type: 'https', uri: 'https://example.com/u' }}
      method="web"
      sender="HBO"
    />,
    container
  );
  return container.querySelector('.unsubscribe-action') as HTMLElement;
};

describe('UnsubscribeHeader', function () {
  beforeEach(function () {
    spyOn(shell, 'openExternal');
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
});
