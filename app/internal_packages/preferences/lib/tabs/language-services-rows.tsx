import React from 'react';
import classnames from 'classnames';
import { shell } from 'electron';
import { localized, LanguageServices } from 'mailspring-exports';
import { SettingsRow, TextField } from 'mailspring-component-kit';

const DEEPL_KEYS_URL = 'https://www.deepl.com/your-account/keys';

function GrammarServerRow() {
  const label = localized('Grammar check server');
  const [, refresh] = React.useReducer((n: number) => n + 1, 0);
  const configured = LanguageServices.languageToolServer();
  return (
    <SettingsRow
      label={label}
      hint={localized(
        'A LanguageTool server. The text of your drafts is sent there while grammar check is on. Leave empty for the public server, or enter your own, such as http://localhost:8081.'
      )}
    >
      <TextField
        aria-label={label}
        placeholder={LanguageServices.DEFAULT_LANGUAGETOOL_SERVER}
        value={configured === LanguageServices.DEFAULT_LANGUAGETOOL_SERVER ? '' : configured}
        onSave={(value) => {
          LanguageServices.setLanguageToolServer(value);
          refresh();
        }}
        saveOnUnmount
      />
    </SettingsRow>
  );
}

function DeepLKeyRow() {
  const [draft, setDraft] = React.useState('');
  const [checking, setChecking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [, refresh] = React.useReducer((n: number) => n + 1, 0);

  const onSave = async () => {
    setChecking(true);
    const problem = await LanguageServices.deepLKeyError(draft);
    setChecking(false);
    if (problem) {
      setError(localized('DeepL didn’t accept this key: %@', problem));
      return;
    }
    await LanguageServices.setDeepLKey(draft);
    setDraft('');
    setError(null);
  };

  const label = localized('Translation (DeepL API key)');
  if (LanguageServices.hasDeepLKey()) {
    return (
      <SettingsRow label={label} hint={localized('API key saved in your system keychain.')}>
        <button
          className="btn"
          onClick={async () => {
            await LanguageServices.setDeepLKey(null);
            refresh();
          }}
        >
          {localized('Remove Key')}
        </button>
      </SettingsRow>
    );
  }
  return (
    <SettingsRow
      label={label}
      hint={
        <>
          {localized('Mail you translate is sent to DeepL.')}{' '}
          <button className="local-model-link" onClick={() => shell.openExternal(DEEPL_KEYS_URL)}>
            {localized('Create a key on deepl.com')}
          </button>
          {error && <div>{error}</div>}
        </>
      }
    >
      <span className="settings-row-controls language-service-key">
        <input
          type="password"
          aria-label={label}
          value={draft}
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && draft.trim() && onSave()}
        />
        <button
          className={classnames('btn', { 'btn-disabled': !draft.trim() || checking })}
          disabled={!draft.trim() || checking}
          onClick={onSave}
        >
          {checking ? localized('Checking…') : localized('Save Key')}
        </button>
      </span>
    </SettingsRow>
  );
}

/** Where grammar check and translation send text: a LanguageTool server and DeepL. */
export const LanguageServicesRows = () => (
  <>
    <GrammarServerRow />
    <DeepLKeyRow />
  </>
);
