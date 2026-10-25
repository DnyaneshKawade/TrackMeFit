// Pack barcodes (T-018c): EAN-13, EAN-8, UPC-A and UPC-E, the codes on Indian
// and most other packs. Pure, so the scan screen and tests share one rule.

/** The digits of a barcode, or null when it can't be one. Spaces and dashes are ignored. */
export function cleanBarcode(text: string): string | null {
  const digits = text.replace(/[\s-]/g, '')
  if (!/^\d+$/.test(digits) || ![8, 12, 13, 14].includes(digits.length)) return null
  return checkDigitOk(digits) ? digits : null
}

/** GTIN check: the last digit matches the others, weighted 3 and 1 from the right. */
function checkDigitOk(code: string): boolean {
  let sum = 0
  for (let i = code.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(code[i]) * w
  return (10 - (sum % 10)) % 10 === Number(code[code.length - 1])
}

/** The same pack can be stored with or without a leading 0 (UPC-A vs EAN-13). */
export function barcodeForms(code: string): string[] {
  const forms = new Set([code, code.replace(/^0+/, '')])
  if (code.length === 12) forms.add('0' + code)
  if (code.length === 13 && code.startsWith('0')) forms.add(code.slice(1))
  return [...forms].filter((c) => c.length >= 8)
}
