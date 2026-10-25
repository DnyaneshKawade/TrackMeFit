// Runs axe on a rendered screen (spec T-055) and lists what a screen reader
// or keyboard user would trip on. Colour contrast needs a real browser, so it
// is left out here.
import axe from 'axe-core'

export async function a11yProblems(root: Element = document.body): Promise<string[]> {
  const result = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } })
  return result.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))
}
