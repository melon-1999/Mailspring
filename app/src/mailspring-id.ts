// Mailspring ID is upstream's account service at id.getmailspring.com: it gates the
// tracking, sharing and activity plugins and syncs their metadata. This fork has no such
// server, so an identity found in a config copied from a Mailspring install must stay
// unused. Set this to true only together with an own server in `rootURLForServer`.
export const MAILSPRING_ID_ENABLED = false;

export function storedIdentity(config: { get(key: string): any }) {
  return MAILSPRING_ID_ENABLED ? config.get('identity') || null : null;
}
