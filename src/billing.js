// Store calendar dates as ISO strings. UTC arithmetic avoids daylight-saving shifts.
export const categories = ['Entertainment', 'Productivity', 'Cloud storage', 'Design', 'Health', 'Other']
export const money = cents => (cents < 0 ? '−' : '') + '$' + (Math.abs(cents) / 100).toLocaleString('en-AU', {
  minimumFractionDigits: 2, maximumFractionDigits: 2
})
export function localToday(now = new Date()) {
  return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}
export const iso = value => new Date(value).toISOString().slice(0, 10)
const time = date => Date.parse(date + 'T00:00:00Z')
export const addDays = (date, count) => iso(time(date) + count * 86400000)
export const daysBetween = (a, b) => (time(b) - time(a)) / 86400000
export const firstDay = date => date.slice(0, 7) + '-01'
export const formatDate = (date, options = { day: 'numeric', month: 'short' }) =>
  new Date(time(date)).toLocaleDateString('en-AU', { ...options, timeZone: 'UTC' })

export function addMonths(date, count) {
  const [year, month, day] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month + count, 0)).getUTCDate()
  return iso(Date.UTC(year, month - 1 + count, Math.min(day, lastDay)))
}

// Always calculate from the original anchor, even after a shorter month.
export function nextDue(service, from) {
  const { anchor, cycle } = service
  if (anchor >= from) return anchor
  const [y, m] = anchor.split('-').map(Number)
  const [year, month] = from.split('-').map(Number)
  const step = cycle === 'Yearly' ? 12 : 1
  const offset = Math.floor(((year - y) * 12 + month - m) / step) * step
  const candidate = addMonths(anchor, offset)
  return candidate < from ? addMonths(anchor, offset + step) : candidate
}

export function payments(services, start, end) {
  const items = []
  for (const item of services) {
    if (item.paused) continue
    let date = nextDue(item, start)
    while (date < end) {
      items.push({ ...item, date })
      date = nextDue(item, addDays(date, 1))
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
}
export const sum = items => items.reduce((total, item) => total + item.cost, 0)
export const annualCost = item => item.paused ? 0 : item.cost * (item.cycle === 'Monthly' ? 12 : 1)
export const annualTotal = items => items.reduce((total, item) => total + annualCost(item), 0)
export const monthlyAverage = items => Math.round(annualTotal(items) / 12)
export function forecast(services, today, count) {
  const start = firstDay(today)
  return Array.from({ length: count }, (_, i) => {
    const date = addMonths(start, i)
    const items = payments(services, i ? date : today, addMonths(date, 1))
    return { date, items, total: sum(items) }
  })
}
export function parsePrice(text) {
  const value = String(text).trim()
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null
  const [dollars, cents = ''] = value.split('.')
  return Number(dollars) * 100 + Number(cents.padEnd(2, '0')) || null
}
export function validDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(time(date)) && iso(time(date)) === date && date >= '1900-01-01' && date <= '2100-12-31'
}
export function validModel(data) {
  const cents = n => Number.isInteger(n) && n > 0 && n < 100000000
  const name = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 48
  return data && name(data.user) && cents(data.budget) && typeof data.dark === 'boolean' &&
    Array.isArray(data.services) && data.services.every(s =>
      s && typeof s.id === 'string' && s.id && name(s.name) && cents(s.cost) && validDate(s.anchor) &&
      ['Monthly', 'Yearly'].includes(s.cycle) && categories.includes(s.category) && typeof s.paused === 'boolean'
    ) && new Set(data.services.map(s => s.id)).size === data.services.length
}
export function makeSample(rows, today) {
  const services = rows.map(({ days, months, ...s }, i) => ({
    ...s, paused: s.paused ?? false, id: 'demo-' + i,
    anchor: months ? addMonths(today, months) : addDays(today, days)
  }))
  const model = { services, user: 'Alex Morgan', budget: 25000, dark: false }
  if (!validModel(model)) throw Error('Invalid example data.')
  return model
}
