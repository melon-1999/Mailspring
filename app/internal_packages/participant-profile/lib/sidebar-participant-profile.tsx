import React from 'react';
import { Contact, DOMUtils } from 'mailspring-exports';
import { RetinaImg, ContactProfilePhoto } from 'mailspring-component-kit';

import { findInAddressBooks } from './participant-profile-data-source';
import { ContactBase } from '../../contacts/lib/ContactInfoMapping';

class IconRow extends React.Component<{ node: React.ReactNode; icon: string }> {
  render() {
    const { node, icon } = this.props;

    if (!node) {
      return false;
    }
    return (
      <div className={`icon-row ${icon}`}>
        <RetinaImg
          url={`mailspring://participant-profile/assets/${icon}-icon@2x.png`}
          mode={RetinaImg.Mode.ContentPreserve}
          style={{ float: 'left' }}
        />
        <span className="selectable" style={{ display: 'block', marginLeft: 25 }}>
          {node}
        </span>
      </div>
    );
  }
}

const withScheme = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

interface SidebarParticipantProfileProps {
  contact: Contact;
}

interface SidebarParticipantProfileState {
  /** The address book entry for this email, when one of the user's address books has it. */
  entry: ContactBase | null;
}

/**
 * The sender's card in the message sidebar: photo, name and email, plus the company, title,
 * phone numbers, websites, address and notes from the user's own address books. It reads
 * nothing from outside this computer.
 */
export default class SidebarParticipantProfile extends React.Component<
  SidebarParticipantProfileProps,
  SidebarParticipantProfileState
> {
  static displayName = 'SidebarParticipantProfile';

  static containerStyles = {
    order: 0,
  };

  _mounted = false;

  state: SidebarParticipantProfileState = { entry: null };

  componentDidMount() {
    this._mounted = true;
    this._findEntry();
  }

  componentDidUpdate(prevProps: SidebarParticipantProfileProps) {
    if (prevProps.contact.email !== this.props.contact.email) {
      this.setState({ entry: null });
      this._findEntry();
    }
  }

  componentWillUnmount() {
    this._mounted = false;
  }

  _findEntry = async () => {
    const { email } = this.props.contact;
    const entry = await findInAddressBooks(email);
    if (this._mounted && email === this.props.contact.email) {
      this.setState({ entry });
    }
  };

  _onSelect = (event: React.MouseEvent<HTMLElement>) => {
    const el = event.target as HTMLElement;
    const sel = document.getSelection();
    if (el.contains(sel.anchorNode) && !sel.isCollapsed) {
      return;
    }
    const anchor = DOMUtils.findFirstTextNode(el);
    const focus = DOMUtils.findLastTextNode(el);
    if (anchor && focus && focus.data) {
      sel.setBaseAndExtent(anchor, 0, focus, focus.data.length);
    }
  };

  render() {
    const { contact } = this.props;
    const { company, title, phoneNumbers, urls, addresses, notes, photoURL } =
      this.state.entry || ({} as Partial<ContactBase>);
    const address = addresses && addresses[0] && addresses[0].formattedValue;

    return (
      <div className="participant-profile">
        <ContactProfilePhoto loading={false} avatar={photoURL} contact={contact} />
        <div className="personal-info">
          {contact.fullName() !== contact.email && (
            <div className="selectable larger" onClick={this._onSelect}>
              {contact.fullName()}
            </div>
          )}

          {(title || company) && (
            <div className="selectable current-job">
              {[title, company].filter(Boolean).join(', ')}
            </div>
          )}

          <div className="selectable email" onClick={this._onSelect}>
            {contact.email}
          </div>
        </div>

        <div className="additional-info">
          {notes && <p className="selectable bio">{notes}</p>}
          {(phoneNumbers || []).map(({ value }) => (
            <IconRow key={value} icon="phone" node={value} />
          ))}
          <IconRow
            icon="location"
            node={
              address && (
                <a
                  className="plain"
                  href={`https://maps.google.com/?q=${encodeURIComponent(address)}`}
                >
                  {address}
                </a>
              )
            }
          />
          {(urls || []).map(({ value }) => (
            <p key={value}>
              <a href={withScheme(value)}>{value}</a>
            </p>
          ))}
        </div>
      </div>
    );
  }
}
