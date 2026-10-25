// Credits on the Me page (spec T-167): the free data, font and code the app
// is built on. Open Food Facts asks for its credit wherever its data shows.

const CREDITS = [
  {
    name: 'Open Food Facts',
    href: 'https://world.openfoodfacts.org',
    text: 'Packaged foods. © Open Food Facts contributors, shared under the Open Database License.',
    licence: { name: 'Open Database License', href: 'https://opendatacommons.org/licenses/odbl/1-0/' },
  },
  {
    name: 'USDA FoodData Central',
    href: 'https://fdc.nal.usda.gov',
    text: 'Lab numbers for raw foods, from the US Department of Agriculture. Free for all to use.',
  },
  {
    name: 'DM Sans',
    href: 'https://github.com/googlefonts/dm-fonts',
    text: 'The font you are reading, under the SIL Open Font License.',
    licence: { name: 'SIL Open Font License', href: 'https://openfontlicense.org' },
  },
  {
    name: 'React, Supabase and Vite',
    href: 'https://github.com/DnyaneshKawade/TrackMeFit/blob/main/package.json',
    text: 'Open-source code the app is built with, under the MIT License.',
  },
] as const

export function Credits() {
  return (
    <section aria-label="Credits">
      <h3>Credits</h3>
      <p className="muted">Track Me Fit is built on free work by others. Thank you.</p>
      <ul className="credits">
        {CREDITS.map((c) => (
          <li key={c.name}>
            <a href={c.href} target="_blank" rel="noreferrer">
              {c.name}
            </a>
            <span className="muted"> {c.text}</span>
            {'licence' in c && (
              <>
                {' '}
                <a href={c.licence.href} target="_blank" rel="noreferrer">
                  Read the {c.licence.name}
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
