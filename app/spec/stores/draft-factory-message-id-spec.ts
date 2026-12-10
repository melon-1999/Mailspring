import { Account, AccountStore } from 'mailspring-exports';
import DraftFactory from '../../src/flux/stores/draft-factory';

describe('DraftFactory Message-ID', () => {
  const draftFor = (emailAddress: string) => {
    const account = new Account({ id: 'a1', emailAddress, name: 'Test' });
    spyOn(AccountStore, 'accountForId').andReturn(account);
    return DraftFactory.createDraft({ accountId: 'a1' });
  };

  it("ends in the sender's domain", async () => {
    const draft = await draftFor('someone@example.org');
    expect(draft.headerMessageId).toMatch(/^[0-9A-F-]{36}@example\.org$/);
  });

  it('still forms a Message-ID when the account address has no domain', async () => {
    const draft = await draftFor('broken');
    expect(draft.headerMessageId).toMatch(/^[0-9A-F-]{36}@localhost$/);
  });
});
