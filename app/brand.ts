/**
 * Single place to configure your company brand for web pages, presenter mode,
 * print PDFs, one-page summaries, and link-preview cards.
 */
export const BRAND = {
  name: 'Your Agency',
  siteUrl: 'https://example.com',
  siteLabel: 'example.com',
  liveProposalsBaseUrl: 'https://proposals.example.com',
  logoPath: '/brand-mark.svg',
  senderName: 'Alex Morgan',
  senderFirstName: 'Alex',
  senderTitle: 'Founder',
  senderPhoto: '', // Optional: '/library/people/founder.webp' (blank uses crisp initials)
  email: 'alex@example.com',
  bookingUrl: 'https://calendly.com/your-agency/30min',
  signature: 'Alex Morgan, Founder, Your Agency',
} as const
