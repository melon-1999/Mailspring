import { localized, Actions, AccountStore } from 'mailspring-exports';
import MailspringStore from 'mailspring-store';
import _ from 'underscore';
import { deleteDroppedSignatureImages } from '../../signature-images';

export interface IDefaultSignatures {
  [accountId: string]: string;
}

export interface ISignature {
  id: string;
  title: string;
  body: string;
  data: {
    title: string;
    templateName: string;
  };
}

export interface ISignatureSet {
  [key: string]: ISignature;
}

class _SignatureStore extends MailspringStore {
  signatures: ISignatureSet;
  defaultSignatures: IDefaultSignatures;

  unsubscribers: Array<() => void>;

  constructor() {
    super();
    this.activate(); // for specs
  }

  activate() {
    this.signatures = AppEnv.config.get(`signatures`);
    this.defaultSignatures = AppEnv.config.get(`defaultSignatures`) || {};

    if (!this.signatures) {
      this.signatures = {};
    }

    // migrate signatures that didn't have a `data` property
    Object.values(this.signatures).forEach(
      (sig) => (sig.data = sig.data || { title: '', templateName: '' })
    );

    if (!this.unsubscribers) {
      this.unsubscribers = [
        Actions.removeSignature.listen(this._onRemoveSignature),
        Actions.upsertSignature.listen(this._onUpsertSignature),
        Actions.setDefaultSignature.listen(this._onSetDefaultSignature),
      ];

      AppEnv.config.onDidChange(`signatures`, () => {
        this.signatures = AppEnv.config.get(`signatures`);
        this.trigger();
      });
      AppEnv.config.onDidChange(`defaultSignatures`, () => {
        this.defaultSignatures = AppEnv.config.get(`defaultSignatures`);
        this.trigger();
      });
    }
  }

  deactivate() {
    throw new Error("Unimplemented - core stores shouldn't be deactivated.");
  }

  getSignatures() {
    return this.signatures;
  }

  getDefaults() {
    return this.defaultSignatures;
  }

  signatureForEmail = (email: string) => {
    return this.signatures[this.defaultSignatures[email]];
  };

  _saveSignatures() {
    AppEnv.config.set(`signatures`, this.signatures);
  }

  _saveDefaultSignatures() {
    AppEnv.config.set(`defaultSignatures`, this.defaultSignatures);
  }

  /** Every signature's HTML, to tell whether a stored picture is still shown somewhere. */
  _allBodies() {
    return Object.values(this.signatures)
      .map((s) => s.body)
      .join(' ');
  }

  _onRemoveSignature = (signatureToDelete: ISignature) => {
    this.signatures = Object.assign({}, this.signatures);
    delete this.signatures[signatureToDelete.id];
    deleteDroppedSignatureImages(signatureToDelete.body, this._allBodies());
    this.trigger();
    this._saveSignatures();
  };

  _onUpsertSignature = (signature: ISignature, id: string) => {
    const previous = this.signatures[id];
    this.signatures[id] = signature;
    if (previous) deleteDroppedSignatureImages(previous.body, this._allBodies());
    this.trigger();
    this._saveSignatures();
  };

  _onSetDefaultSignature = (email: string, signatureId: string | null) => {
    this.defaultSignatures = { ...this.defaultSignatures, [email]: signatureId };
    this.trigger();
    this._saveDefaultSignatures();
  };
}

export const SignatureStore = new _SignatureStore();
