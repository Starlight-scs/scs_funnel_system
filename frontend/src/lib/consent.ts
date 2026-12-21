// Single source of truth for the contact-consent wording. The exact text shown to the
// visitor is saved with each lead, so consent records always match what was on screen.
// DRAFT — pending Northwestern Mutual compliance review.

export const CONSENT_VERSION = '2026-12-21-draft';

export const CONSENT_TEXT =
  'I agree that the Northwestern Mutual office in Decatur, IL, and its representatives may contact me by phone call, text message, or email at the contact details I provided, including by automated means, about my request. Consent is not a condition of any purchase or of applying for any position. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out of texts or HELP for help.';

export const PRIVACY_CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL || 'info@starlightcreativestudios.com';
