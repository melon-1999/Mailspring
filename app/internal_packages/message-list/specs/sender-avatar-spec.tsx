import React from 'react';
import ReactDOM from 'react-dom';
import { Contact, Utils } from 'mailspring-exports';
import {
  SenderAvatar,
  avatarInitial,
  showSenderAvatars,
  SENDER_AVATARS_CONFIG_KEY,
} from '../lib/sender-avatar';

function render(element: React.ReactElement) {
  const container = document.createElement('div');
  ReactDOM.render(element, container);
  return container.firstElementChild as HTMLElement;
}

describe('SenderAvatar', function () {
  describe('avatarInitial', function () {
    it('uses the first letter of the name, upper-cased', function () {
      expect(avatarInitial(new Contact({ name: 'lilian Bowe', email: 'l@example.com' }))).toBe('L');
    });

    it('reads reversed names as first name first', function () {
      expect(avatarInitial(new Contact({ name: 'Bowe, Lilian', email: 'l@example.com' }))).toBe(
        'L'
      );
    });

    it('skips quotes and symbols before the name', function () {
      expect(avatarInitial(new Contact({ name: '"Ünal" (Shop)', email: 'u@example.com' }))).toBe(
        'Ü'
      );
    });

    it('falls back to the address when there is no name', function () {
      expect(avatarInitial(new Contact({ name: '', email: 'noreply@example.com' }))).toBe('N');
    });

    it('shows a question mark without a sender', function () {
      expect(avatarInitial(undefined)).toBe('?');
      expect(avatarInitial(new Contact({ name: '', email: '' }))).toBe('?');
    });
  });

  it('renders the initial on a color derived from the address', function () {
    const contact = new Contact({ name: 'Cloudflare', email: 'noreply@notify.cloudflare.com' });
    const el = render(<SenderAvatar contact={contact} />);
    const probe = document.createElement('div');
    probe.style.backgroundColor = `hsl(${Utils.hueForString(contact.email)}, 50%, 45%)`;

    expect(el.className).toBe('sender-avatar');
    expect(el.textContent).toBe('C');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.style.backgroundColor).toBe(probe.style.backgroundColor);
  });

  it('gives the same address the same color', function () {
    const a = render(<SenderAvatar contact={new Contact({ name: 'A', email: 'x@example.com' })} />);
    const b = render(<SenderAvatar contact={new Contact({ name: 'B', email: 'x@example.com' })} />);
    expect(a.style.backgroundColor).toBe(b.style.backgroundColor);
  });

  describe('showSenderAvatars', function () {
    it('is on unless the setting is turned off', function () {
      spyOn(AppEnv.config, 'get').andCallFake((key) =>
        key === SENDER_AVATARS_CONFIG_KEY ? undefined : null
      );
      expect(showSenderAvatars()).toBe(true);
    });

    it('is off when the setting is false', function () {
      spyOn(AppEnv.config, 'get').andCallFake((key) =>
        key === SENDER_AVATARS_CONFIG_KEY ? false : null
      );
      expect(showSenderAvatars()).toBe(false);
    });
  });
});
