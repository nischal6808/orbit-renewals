import React, { useMemo, useState } from 'react'
import { categories, money, forecast, formatDate, annualTotal } from './billing.js'
import { useOrbit } from './store.jsx'
import { Icon, Mark, Pick, Empty, RenewalList, SectionHead } from './ui.jsx'
import { ServiceTable } from './subscriptions.jsx'

function Waves() {
  return <svg className="waves" viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({length:22}, (_,i) => <path key={i}
      d={'M 52 '+ (220-i*2.1) +' C 185 '+(228-i*6)+' 200 '+(6+i*7)+' 370 '+ (36+i*6)}
      stroke="white" opacity=".23" strokeWidth="1" fill="none"/>)}
  </svg>
}
export function Metrics() {
  const { upcoming, average, annual, budget, services, open } = useOrbit()
  const pct = Math.round(100 * average / budget)
  const over = average > budget
  return <section className="metrics" aria-label="Subscription summary">
    <div className="metric hero">
      <Waves/>
      <div className="metric-title"><i><Icon name="Wallet" size={19}/></i>Monthly average</div>
      <div className="amount">{money(average)} <span>/ mo</span></div>
      <small>{money(annual)} per year</small>
    </div>
    <div className="metric panel">
      <div className="metric-title"><i><Icon name="Layers" size={19}/></i>Active subscriptions</div>
      <div className="amount">{upcoming.length} <span>of {services.length} total</span></div>
      <div className="stack">{upcoming.slice(0,5).map(s => <Mark key={s.id} name={s.name}/>)}
        {upcoming.length > 5 && <span>+{upcoming.length-5}</span>}
        {!upcoming.length && <small>No active services</small>}
      </div>
    </div>
    <div className="metric panel">
      <div className="metric-title"><i><Icon name="Target" size={19}/></i>Monthly budget
        <button className="icon" aria-label="Edit monthly budget" onClick={() => open({ type:'budget' })}><Icon name="Pencil" size={16}/></button>
      </div>
      <div className="amount">{money(budget)}</div>
      <div className={'meter' + (over ? ' over' : '')}><div style={{width:Math.min(pct,100)+'%'}}/></div>
      <small className={over ? 'negative' : ''}>{pct}% used · {money(Math.abs(budget-average))} {over?'over budget':'left'}</small>
    </div>
  </section>
}

// Horizontal Bézier tangents keep the curve within each pair of real totals.
function pathFor(points) {
  return points.map(([x,y],i) => {
    if (!i) return 'M'+x+','+y
    const [px,py] = points[i-1]
    const middle = (x+px)/2
    return 'C'+middle+','+py+' '+middle+','+y+' '+x+','+y
  }).join(' ')
}
export function Chart() {
  const { active, today, open } = useOrbit()
  const [range, setRange] = useState('6 months')
  const [hover, setHover] = useState(null)
  const periods = useMemo(() => forecast(active,today,parseInt(range)),[active,today,range])
  const max = Math.max(...periods.map(m => m.total), 4000)
  const unit = Math.pow(10,Math.floor(Math.log10(max/4)))
  const step = Math.ceil(max/(4*unit))*unit
  const points = periods.map(({total},i) => [i*600/(periods.length-1), 180 - 180*total/(step*4)])
  const line = pathFor(points)
  return <section className="panel forecast">
    <SectionHead title="Payment forecast"><Pick label="Forecast period" value={range}
      change={v=>{setRange(v);setHover(null)}} options={['3 months','6 months','12 months']}/></SectionHead>
    <p className="muted">Scheduled charges from today · AUD</p>
    <div className="plot">
      {[4,3,2,1,0].map(n => <div key={n} className="gridline" style={{top:(4-n)*25+'%'}}>
        <span>{'$'+(n*step/100).toLocaleString('en-AU',{notation:'compact',maximumFractionDigits:2})}</span>
      </div>)}
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8962ff" stopOpacity=".32"/>
          <stop offset="100%" stopColor="#8962ff" stopOpacity=".02"/>
        </linearGradient></defs>
        <path d={line+' L600 180 L0 180Z'} fill="url(#shade)"/>
        <path d={line} fill="none" stroke="var(--line)" strokeWidth="3.2" vectorEffect="non-scaling-stroke"/>
      </svg>
      {periods.map((month,i) => {
        const name = formatDate(month.date, { month:'short' })
        const full = formatDate(month.date, { month:'long',year:'numeric' })
        const left = points[i][0]/6+'%'
        return <React.Fragment key={month.date}>
          <button className="point" aria-label={full+' scheduled charges '+money(month.total)}
            style={{left,top:points[i][1]/1.8+'%'}} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            onClick={() => open({type:'period', title:full, ...month})}>
            {hover === i && <span className={'tooltip '+(i===0?'first':i===periods.length-1?'last':'')}>{name} · {money(month.total)}</span>}
          </button>
          <span className={'axis '+(periods.length===12 && i%2?'sparse':'')} style={{left}}>{name}</span>
        </React.Fragment>
      })}
    </div>
  </section>
}
export function Overview() {
  const { upcoming, services } = useOrbit()
  return <>
    <Metrics/>
    <div className="two-up">
      <Chart/>
      <section className="panel">
        <SectionHead title="Upcoming renewals"><a href="#/calendar">Calendar</a></SectionHead>
        <RenewalList items={upcoming.slice(0,4)}/>
      </section>
    </div>
    <section className="panel table-wrap">
      <SectionHead title="My subscriptions"><a href="#/subscriptions">View all</a></SectionHead>
      <ServiceTable rows={[...upcoming,...services.filter(s=>s.paused)].slice(0,5)}/>
    </section>
  </>
}
const colors = ['#7551ec','#39b9b0','#64a0ff','#ffa453','#e474aa','#94a0ad']
export function Insights() {
  const { active, annual } = useOrbit()
  const groups = categories.map((name,i) => ({
    name, color:colors[i], amount:annualTotal(active.filter(s => s.category === name))
  })).filter(g=>g.amount).sort((a,b)=>b.amount-a.amount)
  let start = 0
  const slices = groups.map(g => {
    const end = start + g.amount/annual*100
    const part = g.color+' '+start+'% '+end+'%'
    start = end
    return part
  })
  return <>
    <Metrics/>
    <div className="two-up">
      <section className="panel">
        <SectionHead title="Annual cost by category"/>
        {!annual ? <Empty>No active subscriptions.</Empty> : <div className="breakdown">
          <div className="donut" aria-hidden="true" style={{background:'conic-gradient('+slices.join(',')+')'}}>
            <div><b>{active.length}</b><small>active plans</small></div>
          </div>
          <div className="grow">{groups.map(g =>
            <div className="legend" key={g.name}><i style={{background:g.color}}/>{g.name}<strong>{money(g.amount)}</strong></div>)}</div>
        </div>}
      </section>
      <section className="panel">
        <SectionHead title="Billing mix"/>
        {['Monthly','Yearly'].map(cycle => {
          const rows = active.filter(s=>s.cycle===cycle)
          return <div className="mix" key={cycle}><span>{cycle} plans ({rows.length})</span><b>{money(annualTotal(rows))} / yr</b></div>
        })}
        <p className="muted note">The monthly average spreads yearly fees over 12 months. The forecast counts each charge in full when it falls due. Paused plans are excluded.</p>
      </section>
    </div>
    <Chart/>
  </>
}