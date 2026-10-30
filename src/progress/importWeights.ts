// Bring in weights from another app (spec T-045b). Most apps export a table
// with a date column and a weight column; we find both by their headings.

export interface ImportedWeight {
  date: string
  kg: number
}

export interface WeightImport {
  weights: ImportedWeight[]
  /** Rows without a readable date or a weight from 20 to 350 kg. */
  skipped: number
  /** Why nothing could be read, in plain words. */
  problem?: string
}

const LB = 0.45359237

/** Splits one CSV line, keeping commas inside quotes. */
function cells(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else quoted = !quoted
    } else if (c === sep && !quoted) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 2026-10-30, 2026/10/30 or 30/10/2026 (day first, as in India), with or without a time. */
export function readDate(text: string): string | null {
  const t = text.trim()
  let y: number, m: number, d: number
  const ymd = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t)
  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(t)
  if (ymd) [y, m, d] = [Number(ymd[1]), Number(ymd[2]), Number(ymd[3])]
  else if (dmy) [d, m, y] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])]
  else return null
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  return `${y}-${pad(m)}-${pad(d)}`
}

/** Weights from a table. The last weight on a day wins; days after `today` are skipped. */
export function parseWeights(text: string, today: string): WeightImport {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return { weights: [], skipped: 0, problem: 'This file has no rows.' }
  const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : lines[0].includes('\t') ? '\t' : ','
  const head = cells(lines[0], sep).map((h) => h.toLowerCase())
  const dateCol = head.findIndex((h) => /date|day|time/.test(h))
  const weightCol = head.findIndex((h) => /weight|^kg$|^lbs?$|\(kg\)|\(lbs?\)/.test(h) && !/goal|target|fat|lean|muscle|bmi/.test(h))
  if (dateCol < 0 || weightCol < 0) return { weights: [], skipped: 0, problem: 'We couldn’t find a date and a weight column.' }
  const pounds = /lb/.test(head[weightCol])
  const byDay = new Map<string, number>()
  let skipped = 0
  for (const line of lines.slice(1)) {
    const c = cells(line, sep)
    const date = readDate(c[dateCol] ?? '')
    const raw = Number((c[weightCol] ?? '').replace(',', '.'))
    const kg = Math.round((pounds ? raw * LB : raw) * 10) / 10
    if (!date || date > today || !(kg >= 20 && kg <= 350)) skipped++
    else byDay.set(date, kg)
  }
  const weights = [...byDay].map(([date, kg]) => ({ date, kg })).sort((a, b) => a.date.localeCompare(b.date))
  return { weights, skipped, problem: weights.length ? undefined : 'No weights could be read from this file.' }
}
