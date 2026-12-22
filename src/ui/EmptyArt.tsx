// Small line drawings for empty screens (T-223). Drawn in the app's own
// colours, so they follow light and dark looks. Decoration only.

const ART = {
  // Two friends side by side.
  friends: (
    <>
      <circle cx="44" cy="34" r="12" />
      <path d="M22 76c0-14 10-24 22-24s22 10 22 24" />
      <circle cx="80" cy="38" r="10" className="soft" />
      <path d="M62 76c1-11 8-19 18-19s18 8 18 19" className="soft" />
    </>
  ),
  // A flag on a small hill.
  goal: (
    <>
      <path d="M14 78c18-16 34-22 46-22s30 6 46 22" />
      <path d="M60 56V18" />
      <path d="M60 18l26 9-26 9" className="fill" />
    </>
  ),
  // A plate with a spoon.
  search: (
    <>
      <circle cx="56" cy="46" r="28" />
      <circle cx="56" cy="46" r="17" className="soft" />
      <path d="M98 20v52" />
      <path d="M94 20v14a4 4 0 0 0 8 0V20" />
    </>
  ),
  // A dumbbell.
  workout: (
    <>
      <path d="M34 46h52" />
      <rect x="20" y="30" width="12" height="32" rx="4" className="fill" />
      <rect x="88" y="30" width="12" height="32" rx="4" className="fill" />
      <rect x="10" y="36" width="8" height="20" rx="3" />
      <rect x="102" y="36" width="8" height="20" rx="3" />
    </>
  ),
}

export type ArtKind = keyof typeof ART

export function EmptyArt({ kind }: { kind: ArtKind }) {
  return (
    <svg className="empty-art" viewBox="0 0 120 90" width="120" height="90" aria-hidden="true" focusable="false">
      {ART[kind]}
    </svg>
  )
}
