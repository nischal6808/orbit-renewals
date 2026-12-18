import React, { useState, useMemo } from 'react'
import { categories, formatDate, money, nextDue, annualCost } from './billing.js'
import { useOrbit } from './store.jsx'
import { Icon, Mark, Pick, Empty, SectionHead } from './ui.jsx'

export function ServiceTable({rows}) {
  const { today, open } = useOrbit()
  if (!rows.length) return <Empty>No matching subscriptions.</Empty>
  return <table>
    <thead><tr><th>Service</th><th>Category</th><th>Next renewal</th><th>Price</th><th>Status</th><th><span className="sr">Edit</span></th></tr></thead>
    <tbody>{rows.map(s => {
      const date = s.paused ? 'Paused' : formatDate(nextDue(s,today), {day:'numeric',month:'short',year:'numeric'})
      const edit = () => open({type:'edit',item:s})
      return <tr key={s.id}>
        <td><button className="service" onClick={edit}><Mark name={s.name}/>
          <span className="ellipsis"><strong>{s.name}</strong><small>{date}</small></span>
        </button></td>
        <td>{s.category}</td><td>{s.paused ? '—' : date}</td>
        <td><strong>{money(s.cost)}</strong><span className="cycle"> / {s.cycle === 'Monthly' ? 'mo' : 'yr'}</span></td>
        <td><span className={s.paused ? 'tag paused' : 'tag'}>{s.paused ? 'Paused' : 'Active'}</span></td>
        <td><button className="icon" aria-label={'Edit ' + s.name} onClick={edit}><Icon name="Pencil" size={16}/></button></td>
      </tr>
    })}</tbody>
  </table>
}
export function Subscriptions() {
  const { services, today } = useOrbit()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [status, setStatus] = useState('All statuses')
  const [sort, setSort] = useState('Next renewal')
  const rows = useMemo(() => services.filter(s =>
    s.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (category === 'All categories' || category === s.category) &&
    (status === 'All statuses' || s.paused === (status === 'Paused'))
  ).sort((a,b) => {
    if (sort === 'Name A–Z') return a.name.localeCompare(b.name)
    if (sort === 'Highest cost') return annualCost(b) - annualCost(a)
    return Number(a.paused) - Number(b.paused) || nextDue(a,today).localeCompare(nextDue(b,today))
  }), [services, query, category, status, sort, today])
  return <section className="panel table-wrap">
    <SectionHead title={'All subscriptions (' + rows.length + ')'}/>
    <div className="filters">
      <label className="search"><Icon name="Search" size={18}/><input type="search" aria-label="Search subscriptions"
        placeholder="Search subscriptions" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <Pick label="Filter by category" value={category} change={setCategory} options={['All categories', ...categories]}/>
      <Pick label="Filter by status" value={status} change={setStatus} options={['All statuses','Active','Paused']}/>
      <Pick label="Sort by" value={sort} change={setSort} options={['Next renewal','Name A–Z','Highest cost']}/>
    </div>
    <ServiceTable rows={rows}/>
    {!rows.length && services.length > 0 && <button className="secondary" onClick={() => {
      setQuery(''); setCategory('All categories'); setStatus('All statuses')
    }}>Clear filters</button>}
  </section>
}