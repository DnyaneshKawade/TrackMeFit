// The terms of use (spec T-168): the words only. The build turns them into
// /terms.html (build/privacyPage.ts), so people can read them signed out.

import { CONTACT_EMAIL, type Section } from './privacy'

/** Change this date whenever the words below change. */
export const TERMS_UPDATED = '25 October 2026'

export const TERMS_SECTIONS: Section[] = [
  {
    heading: 'About these rules',
    lines: [
      'Track Me Fit is a free diet and workout app for India.',
      'By using it, you agree to these rules.',
      'Please read them with our privacy policy.',
    ],
  },
  {
    heading: 'Who can use it',
    lines: [
      'You must be 18 or older.',
      'Under 18, a parent must say yes and link their own account.',
    ],
  },
  {
    heading: 'Not a doctor',
    lines: [
      'The app gives general help with food and exercise.',
      'It is not medical advice, and it is not a doctor.',
      'Have a health problem, or are you pregnant? Talk to a doctor before you start.',
      'Stop and get help if something hurts or feels wrong.',
    ],
  },
  {
    heading: 'Food numbers',
    lines: [
      'Food numbers come from pack labels, food tables and other people.',
      'They may not be exact. Check the pack when it matters.',
    ],
  },
  {
    heading: 'What you add is yours',
    lines: [
      'You own what you add: foods, photos, notes and plans.',
      'You let us keep it and show it in the app.',
      'Only you and the people you share with can see it.',
      'Only add things that are yours, or that you may share.',
      'Do not copy other people’s photos, plans or food lists.',
    ],
  },
  {
    heading: 'Coaches',
    lines: [
      'Coaches are not our staff.',
      'Each coach is responsible for their own advice.',
      'A coach may share only plans they made or may use.',
    ],
  },
  {
    heading: 'Report a copy',
    lines: [
      'Think someone copied your work? Use "Ask for a change" on the Account page.',
      `Or email us at ${CONTACT_EMAIL}.`,
      'Tell us what was copied and where you saw it.',
      'We look into it and may remove the copy.',
    ],
  },
  {
    heading: 'Fair use',
    lines: [
      '- Do not try to break the app or get into other accounts.',
      '- Do not use it to hurt, cheat or spam people.',
      'We may close an account that breaks these rules.',
    ],
  },
  {
    heading: 'Changes and leaving',
    lines: [
      'The app is free and comes as it is.',
      'We may change the app or these rules.',
      'When the rules change, we change the date at the top.',
      'You can delete your account at any time. See /delete-account.html.',
      'These rules follow the law of India.',
    ],
  },
]
