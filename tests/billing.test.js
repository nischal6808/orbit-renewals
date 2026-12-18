import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { addDays, addMonths, annualTotal, daysBetween, forecast, localToday, makeSample,
  monthlyAverage, nextDue, parsePrice, payments, sum, validDate, validModel } from '../src/billing.js'

const plan = { name:'Book club', cycle:'Monthly', anchor:'2026-01-31', cost:999, paused:false }
const annual = { ...plan, name:'Bike club', cycle:'Yearly', cost:12000 }
const sample = makeSample(JSON.parse(readFileSync(new URL('../public/services.json', import.meta.url))), '2026-12-18')

test('February clamps the original day without moving March', () => {
  assert.equal(nextDue(plan,'2026-02-01'),'2026-02-28')
  assert.equal(nextDue(plan,'2026-03-01'),'2026-03-31')
})
test('Leap day returns when it exists again', () => {
  const leap = { ...annual, anchor:'2024-02-29' }
  assert.equal(nextDue(leap,'2025-01-01'),'2025-02-28')
  assert.equal(nextDue(leap,'2028-02-01'),'2028-02-29')
})
test('A charge due today is retained', () => assert.equal(nextDue(plan,'2026-01-31'),'2026-01-31'))
test('A future starting date is respected', () => assert.equal(nextDue(plan,'2025-11-01'), plan.anchor))
test('Month and year boundaries are handled', () => {
  assert.equal(addMonths('2026-12-30',1),'2027-01-30')
  assert.equal(addDays('2026-12-31',1),'2027-01-01')
})
test('Date-only calculations count calendar days', () => {
  assert.equal(daysBetween('2026-10-03','2026-10-05'),2)
  assert.equal(localToday(new Date(2026,9,4,0,1)),'2026-10-04')
})
test('The range includes its first day and excludes its end', () => {
  const list=payments([plan,annual],'2026-01-31','2026-02-28')
  assert.equal(list.length,2)
  assert.equal(sum(list),12999)
})
test('Monthly average and annual commitments use integer cents', () => {
  assert.equal(monthlyAverage([annual,plan]),1999)
  assert.equal(annualTotal([annual,plan]),23988)
  assert.equal(monthlyAverage([{...annual,cost:100},{...annual,cost:100}]),17)
})
test('Paused subscriptions disappear from forecasts and totals', () => {
  const paused = [{ ...plan,paused:true }]
  assert.equal(monthlyAverage(paused),0)
  assert.deepEqual(payments(paused,'2026-01-01','2027-01-01'),[])
})
test('Yearly fee appears once, in the payment month', () => {
  assert.deepEqual(forecast([annual,plan],'2026-01-20',3).map(m=>m.total),[12999,999,999])
})
test('Input rejects zero, signs, excess precision and invalid dates', () => {
  for (const value of ['0','0.00','-1','5.999','1e2','3.','abc','1000000']) assert.equal(parsePrice(value),null)
  assert.equal(parsePrice('6.5'),650)
  assert.equal(parsePrice('0.01'),1)
  assert.equal(validDate('2026-02-29'),false)
  assert.equal(validDate('2028-02-29'),true)
})
test('Invalid stored data and duplicate IDs are rejected', () => {
  assert.ok(validModel(sample))
  assert.ok(!validModel({...sample,budget:0}))
  assert.ok(!validModel({...sample,services:[...sample.services,sample.services[0]]}))
})
test('Reference data matches totals at the assessment date', () => {
  assert.equal(annualTotal(sample.services),198486)
  assert.equal(monthlyAverage(sample.services),16541)
  assert.equal(forecast(sample.services,'2026-12-18',1)[0].total,1399 + 2099 + 2400 + 449 + 1699 + 3299)
})