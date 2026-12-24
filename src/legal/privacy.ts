// The privacy policy (spec T-077): the words only. The build turns them into
// /privacy.html (build/privacyPage.ts), so app stores and people can read it
// signed out.

/** Change this date whenever the words below change. */
export const UPDATED = '24 December 2026'

/** The email people can write to (T-089). Empty would point to "Ask for a
 * change" only. */
export const CONTACT_EMAIL = 'trackmefit5@gmail.com'

/** Who answers questions and complaints about data (T-089). */
export const CONTACT_NAME = 'Track Me Fit'

export interface Section {
  heading: string
  /** Each item is one paragraph; a list item starts with "- ". */
  lines: string[]
}

export const SECTIONS: Section[] = [
  {
    heading: 'Who we are',
    lines: [
      'Track Me Fit is a free diet and workout app for India.',
      'This page says what we keep about you, and why.',
      'It also says who can see it, and how to remove it.',
    ],
  },
  {
    heading: 'What we keep',
    lines: [
      '- Your account: name and email. Coaches also give a phone number.',
      '- Your details: birth date, height, sex, goal and food habits.',
      '- What you log: food, water, weight, body size, workouts and check-ins.',
      '- Progress photos and coach certificates you add.',
      '- Messages between you and your coach.',
      '- Requests, feedback and food reports you send us, and our answers.',
      '- Phone alerts you turn on, and your phone’s alert address.',
      '- Your friend code, and who follows you.',
      'Your weight, food and photos are health data. We treat them with extra care.',
    ],
  },
  {
    heading: 'Why we keep it',
    lines: [
      'We use it only to run the app for you.',
      'For example, to show your log and work out your targets.',
      'We also count which set changes help people get stronger. These counts never show who you are.',
      'We count food searches that find nothing, by their words only.',
      'The Ask box keeps no history of your questions.',
      'If it has no answer, we keep only the words.',
      'No name is kept with them.',
      'This helps us write new answers.',
      'You can speak to search foods and exercises. Your phone turns the sound into words.',
      'On many phones, Google or Apple hears the sound to do this.',
      'We never get or keep the sound. We only get the words.',
      'You can share a food you made. If we approve it, everyone can find it.',
      'Your name is not shown with it.',
      'It stays in the food list even if you delete it later.',
      'We do not sell your data. We do not show ads.',
      'We do not share it with other companies for their own use.',
    ],
  },
  {
    heading: 'Who can see it',
    lines: [
      '- You.',
      '- Your coach, only while you share with them.',
      '- Friends you allow. They see your workouts and first name only.',
      '- Our support team, to fix a problem you tell us about.',
      'A coach sees your food log, targets, workouts and plans.',
      'They also see your weight, body size and signup answers.',
      'Photos and health answers stay private unless you share them.',
      'You turn each one on or off under Your coach.',
      'They see your check-ins and messages too.',
      'They can change your targets, meal plan and workout plans.',
      'You say yes before a coach sees anything.',
      'Support may sign in as you to see the problem.',
      'Each time is saved in a log with the reason.',
      'Photos are private. Only you can open them, and a coach you share them with.',
    ],
  },
  {
    heading: 'Where it is kept',
    lines: [
      'Your data is kept with Supabase, in their Mumbai data centre.',
      'The app itself is served by Vercel.',
      'With Google sign-in, Google gives us your name and email.',
      'Phone alerts pass through Google or Apple to reach your phone.',
      'They see only the alert text.',
      'Data goes over a safe, locked connection.',
    ],
  },
  {
    heading: 'Your rights',
    lines: [
      'Open Account in the app to use these rights.',
      '- My report: see your food, workout and progress stats.',
      '- Ask for a summary: we send a summary of your data.',
      '- Ask for a change: tell us what is wrong. We answer within 90 days.',
      '- Delete my account: this removes your account, data and photos.',
      'Without the app, see the page on deleting your account at /delete-account.html.',
      'You can also fix most things yourself in the app.',
    ],
  },
  {
    heading: 'Taking back your yes',
    lines: [
      'You can take back your yes at any time.',
      '- Stop sharing with your coach under Your coach. They can no longer see your data.',
      '- Delete your account to stop everything.',
      'Taking it back does not change what was done before.',
    ],
  },
  {
    heading: 'How long we keep it',
    lines: [
      'We keep your data until you delete your account.',
      'Then it is removed at once, with your photos.',
      'Our admin log keeps that we deleted an account, and why.',
    ],
  },
  {
    heading: 'Age',
    lines: [
      'Track Me Fit is for people aged 13 and over.',
      'Under 18, a parent says yes first, with their own account.',
      'The parent can take back their yes at any time.',
      'Coaches must be 18 or older.',
    ],
  },
  {
    heading: 'Changes to this page',
    lines: ['If we change this page, we change the date at the top.'],
  },
]

/** How to reach us, with the email once there is one. */
export function contactLines(email = CONTACT_EMAIL, name = CONTACT_NAME): string[] {
  return [
    'Use "Ask for a change" on the Account page in the app.',
    ...(email ? [`Or email us at ${email}.`, `${name} answers every question and complaint about your data.`] : []),
    'We answer within 90 days, as India\'s data law asks.',
    'Not happy with our answer? You can complain to the Data Protection Board of India.',
  ]
}
