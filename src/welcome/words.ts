// Words for the welcome page (spec T-224b). Kept in src so the words test
// checks them. The page itself is written at build time by build/welcomePage.ts.

export const WELCOME = {
  title: 'Track Me Fit',
  tagline: 'Eat well. Train smart. Free for India.',
  intro: 'A diet and workout app made for Indian food and Indian homes. No ads.',
  kicker: 'Free diet and workout app',
  open: 'Start free',
  features: [
    { icon: '🍛', title: 'Indian food, easy', text: 'Log roti, dal, poha and dosa in a few taps. Speak a meal to log it.' },
    { icon: '🏋️', title: 'Plans that fit you', text: 'Gym or home workouts that grow with you. Each change has a reason.' },
    { icon: '🎯', title: 'A coach in your pocket', text: 'A weekly check suggests one small change. You choose to use it.' },
    { icon: '💬', title: 'Ask anything', text: 'Fitness questions answered in simple English or Hinglish.' },
    { icon: '👥', title: 'Friends and gyms', text: 'Join challenges with friends, or with your gym and trainer.' },
    { icon: '🔒', title: 'Your data stays yours', text: 'No ads and no selling of data. Delete your account any time.' },
  ],
  shots: [
    { file: '/screenshots/today.png', alt: 'Today: calories, protein and meals' },
    { file: '/screenshots/workouts.png', alt: 'Workouts: your plan and records' },
    { file: '/screenshots/progress.png', alt: 'Progress: weight average and wins' },
  ],
  stats: [
    { big: '₹0', small: 'Free for all' },
    { big: '0 ads', small: 'Ever' },
    { big: 'Hinglish', small: 'Ask your way' },
  ],
  shotsTitle: 'See the app',
  endTitle: 'Start today',
  endText: 'It takes one minute to set up.',
  footer: 'Made in India.',
} as const
