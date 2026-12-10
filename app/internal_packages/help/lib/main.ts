import { ipcRenderer } from 'electron';
import { Actions, PreferencesUIStore, localized } from 'mailspring-exports';

export const HELP_TAB_ID = 'Help';

let helpTab = null;

const openHelp = () => {
  Actions.openPreferences();
  Actions.switchPreferencesTab(HELP_TAB_ID);
};

export function activate() {
  helpTab = new PreferencesUIStore.TabItem({
    tabId: HELP_TAB_ID,
    displayName: localized('Help'),
    componentClassFn: () => require('./preferences-help').default,
    order: 99,
  });
  PreferencesUIStore.registerPreferencesTab(helpTab);
  // Sent by the main process for Help in the application menu.
  ipcRenderer.on('open-help', openHelp);
}

export function deactivate() {
  ipcRenderer.removeListener('open-help', openHelp);
  if (helpTab) {
    PreferencesUIStore.unregisterPreferencesTab(helpTab.tabId);
    helpTab = null;
  }
}
