import React from 'react';
import classNames from 'classnames';
import { localized } from 'mailspring-exports';
import { LoadingSpinner } from 'mailspring-component-kit';
import {
  UnsubscribeOption,
  UnsubscribeResult,
  performOneClickUnsubscribe,
  performMailtoUnsubscribe,
  performWebUnsubscribe,
} from './unsubscribe-service';
import { confirmUnsubscribe, UnsubscribeMethod } from './confirm-unsubscribe';
import { isUnsubscribed, markUnsubscribed, onUnsubscribedChange } from './unsubscribed-senders';

interface UnsubscribeHeaderProps {
  /** The unsubscribe option to use */
  option: UnsubscribeOption;
  /** The method to use for unsubscribing */
  method: UnsubscribeMethod;
  /** The sender's name, shown in the confirmation */
  sender: string;
  /** The sender's address, under which a one-click unsubscribe is remembered */
  senderEmail: string;
}

type UnsubscribeState = 'idle' | 'loading' | 'success' | 'error';

interface UnsubscribeHeaderState {
  state: UnsubscribeState;
  errorMessage?: string;
}

/**
 * Displays an unsubscribe link in the message header area.
 *
 * Supports multiple unsubscribe methods:
 * - one-click: RFC 8058 HTTP POST (shows loading/success/error states)
 * - mailto: Opens composer with pre-filled unsubscribe email
 * - web/body-link: Opens URL in browser
 */
export class UnsubscribeHeader extends React.Component<
  UnsubscribeHeaderProps,
  UnsubscribeHeaderState
> {
  static displayName = 'UnsubscribeHeader';

  private _mounted = false;
  private _unlisten?: () => void;

  state: UnsubscribeHeaderState = {
    state: this._rememberedState(),
  };

  componentDidMount() {
    this._mounted = true;
    this._unlisten = onUnsubscribedChange(() => {
      if (this.state.state === 'idle' && this._rememberedState() === 'success') {
        this.setState({ state: 'success' });
      }
    });
  }

  componentWillUnmount() {
    this._mounted = false;
    this._unlisten?.();
  }

  componentDidUpdate(prevProps: UnsubscribeHeaderProps) {
    // Reset state when the unsubscribe option changes (e.g., navigating between messages)
    if (
      prevProps.option.uri !== this.props.option.uri ||
      prevProps.senderEmail !== this.props.senderEmail
    ) {
      this.setState({ state: this._rememberedState(), errorMessage: undefined });
    }
  }

  private _rememberedState(): UnsubscribeState {
    return isUnsubscribed(this.props.senderEmail) ? 'success' : 'idle';
  }

  private _handleClick = async () => {
    // Prevent multiple clicks while an operation is in progress
    if (this.state.state !== 'idle') {
      return;
    }

    const { option, method, sender } = this.props;
    if (!confirmUnsubscribe(sender, method)) {
      return;
    }

    switch (method) {
      case 'one-click':
        await this._performOneClick(option.uri);
        break;

      case 'mailto':
        await this._performMailto(option.uri);
        break;

      case 'web':
      case 'body-link':
        this._performWeb(option.uri);
        break;
    }
  };

  private async _performOneClick(url: string) {
    this.setState({ state: 'loading', errorMessage: undefined });

    const result: UnsubscribeResult = await performOneClickUnsubscribe(url);

    if (!this._mounted) return;

    if (result.success) {
      markUnsubscribed(this.props.senderEmail);
      this.setState({ state: 'success' });
    } else {
      this.setState({ state: 'error', errorMessage: result.error });
    }
  }

  private _performMailto(uri: string) {
    try {
      performMailtoUnsubscribe(uri);
    } catch (err) {
      console.error('Failed to open unsubscribe email:', err);
    }
  }

  private _performWeb(url: string) {
    try {
      performWebUnsubscribe(url);
    } catch (err) {
      console.error('Failed to open unsubscribe URL:', err);
    }
  }

  private _handleRetry = () => {
    this.setState({ state: 'idle', errorMessage: undefined });
  };

  render() {
    const { state } = this.state;

    const className = classNames('unsubscribe-action', {
      'unsubscribe-loading': state === 'loading',
      'unsubscribe-success': state === 'success',
      'unsubscribe-error': state === 'error',
    });

    if (state === 'loading') {
      return (
        <span className={className}>
          <LoadingSpinner className="unsubscribe-spinner" />
          {localized('Unsubscribing...')}
        </span>
      );
    }

    if (state === 'success') {
      return <span className={className}>{localized('Unsubscribed')}</span>;
    }

    if (state === 'error') {
      return (
        <span className={className}>
          <span className="unsubscribe-error-message">{localized('Unsubscribe failed')}</span>
          <a className="unsubscribe-retry" onClick={this._handleRetry}>
            {localized('Try again')}
          </a>
        </span>
      );
    }

    // Idle state - show clickable link
    return (
      <a className={className} onClick={this._handleClick}>
        {localized('Unsubscribe')}
      </a>
    );
  }
}

export default UnsubscribeHeader;
