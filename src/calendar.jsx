import React, { useState } from 'react'
import { addMonths, firstDay, payments, formatDate, money, sum, addDays, daysBetween } from './billing.js'
import { useOrbit } from './store.jsx'
import { Mark, Icon, RenewalList, SectionHead } from './ui.jsx'

export function Calendar() {
  const { active, today } = useOrbit()
  const [offset, setOffset] = useState(0)
  const [selected, select] = useState('')
  const start = addMonths(firstDay(today), offset)
  const end = addMonths(start, 1)
  const items = payments(active, offset ? start : today, end)
  const filtered = selected ? items.filter(i=>i.date===selected) : items
  const blanks = (new Date(start+'T00:00Z').getUTCDay()+6)%7
  const shift = n => { setOffset(n); select('') }
  return <div className="two-up calendar">
    <section className="panel">
      <SectionHead title={formatDate(start,{month:'long',year:'numeric'})}>
        <div className="row">
          <button className="icon" disabled={!offset} onClick={()=>shift(offset-1)} aria-label="Previous month"><Icon name="ChevronLeft"/></button>
          <button className="text" onClick={()=>shift(0)}>Today</button>
          <button className="icon" disabled={offset>=23} onClick={()=>shift(offset+1)} aria-label="Next month"><Icon name="ChevronRight"/></button>
        </div>
      </SectionHead>
      <div className="month">
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><small key={day}>{day}</small>)}
        {Array.from({length:blanks},(_,i)=><span key={'blank'+i}/>)}
        {Array.from({length:daysBetween(start,end)},(_,i)=>{
          const date = addDays(start,i)
          const bills = items.filter(item=>item.date===date)
          return <button disabled={date<today} key={date} className={date===today?'today':''}
            aria-label={formatDate(date)+', '+bills.length+' renewals'} aria-pressed={date===selected}
            onClick={()=>select(selected===date?'':date)}>
            {i+1}<span>{bills.slice(0,1).map(s=><Mark key={s.id} name={s.name}/>)}{bills.length>1 && <small>+{bills.length-1}</small>}</span>
          </button>
        })}
      </div>
      <p className="muted note">Select a date to see its charges. Only payments due today or later are shown.</p>
    </section>
    <section className="panel">
      <SectionHead title={selected?formatDate(selected):'Scheduled payments'}>
        {selected && <button className="text" onClick={()=>select('')}>Show month</button>}
      </SectionHead>
      <div className="amount">{money(sum(filtered))}</div>
      <RenewalList items={filtered} dates/>
    </section>
  </div>
}