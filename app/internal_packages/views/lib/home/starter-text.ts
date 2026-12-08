import { localized } from 'mailspring-exports';

/**
 * The starters' names and descriptions in the interface language. `manifest.json` holds the
 * English text; it is repeated here as literal `localized()` calls because
 * `scripts/format-localizations.js` only collects those, and would prune keys passed in from
 * a manifest. A starter missing here shows its manifest text.
 */
export function starterText(id: string): { name: string; description: string } | null {
  switch (id) {
    case 'daily-briefing':
      return {
        name: localized('Daily Briefing'),
        description: localized(
          'What arrived today, what needs you first, and who is waiting on a reply, summarized on this device.'
        ),
      };
    case 'family-plans':
      return {
        name: localized('Family Plans'),
        description: localized(
          "Your month of kids' events and family visits, with the weather. Prints on one page for the fridge."
        ),
      };
    case 'hubspot':
      return {
        name: localized('HubSpot'),
        description: localized(
          "Your HubSpot CRM beside the conversation: the contact's deals, tasks, tickets and activity. Log emails, notes and follow-up tasks without leaving your inbox."
        ),
      };
    case 'kanban':
      return {
        name: localized('Board'),
        description: localized('Sort conversations into To do, Waiting and Done columns.'),
      };
    case 'newsletters':
      return {
        name: localized('Newsletters'),
        description: localized(
          'Read your newsletters like a magazine, and find the ones you never open.'
        ),
      };
    case 'packages':
      return {
        name: localized('Packages'),
        description: localized(
          'Track shipments from carrier and store emails, arriving and delivered.'
        ),
      };
    case 'people':
      return {
        name: localized('People'),
        description: localized(
          'Who you write to most, where those conversations live, and who you have lost touch with.'
        ),
      };
    case 'rides':
      return {
        name: localized('Rides & Receipts'),
        description: localized(
          'Chart what you spend on rides, deliveries and other receipts each month.'
        ),
      };
    case 'sender-context':
      return {
        name: localized('Sender Context'),
        description: localized(
          'Your history with the person in the open thread, beside the conversation.'
        ),
      };
    case 'week-ahead':
      return {
        name: localized('Week Ahead'),
        description: localized(
          "This week's meetings next to your recent mail with the people in them, a prep list, and your free time."
        ),
      };
    default:
      return null;
  }
}
