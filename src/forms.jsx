import React, { useState, useRef, useEffect } from 'react'
import { categories, money, parsePrice, validDate, nextDue, addDays, payments } from './billing.js'
import { useOrbit } from './store.jsx'
import { Icon, RenewalList } from './ui.jsx'

function Field({label, error, options, ...props}) {
  const id = React.useId()
  const control = {...props, id, 'aria-invalid':Boolean(error), 'aria-describedby':error ? id+'-error' : undefined}
  return <div className="field"><label htmlFor={id}>{label}</label>
    {options ? <div className="select-wrap">
      <select {...control}>{options.map(o=><option key={o}>{o}</option>)}</select><Icon name="ChevronDown" size={16}/>
    </div> : <input {...control}/>}
    {error && <small id={id+'-error'} role="alert" className="negative">{error}</small>}
  </div>
}
function Actions({children, submit, danger=false}) {
  const { open } = useOrbit()
  return <div className="actions">{children}<span className="grow"/>
    <button type="button" className="secondary" onClick={()=>open(null)}>Cancel</button>
    <button className={danger?'danger':'primary'} type="submit">{submit}</button>
  </div>
}
const amountIssue = 'Enter a positive amount up to 999999.99 with at most two decimal places.'
function ServiceForm({ item }) {
  const { today, editService, open } = useOrbit()
  const [values, change] = useState({
    name:item?.name ?? '', category:item?.category ?? categories[0],
    price:item ? (item.cost/100).toFixed(2) : '', cycle:item?.cycle ?? 'Monthly',
    date:item ? nextDue(item,today) : today, paused:item?.paused ?? false
  })
  const [errors, setErrors] = useState({})
  function field(name) {
    return {value:values[name], error:errors[name], onChange:e=>{
      change({...values,[name]:e.target.value})
      setErrors({...errors,[name]:''})
    }}
  }
  function submit(event) {
    event.preventDefault()
    const bad = {}
    const cost = parsePrice(values.price)
    if (!values.name.trim()) bad.name = 'Enter the service name.'
    if (!cost) bad.price = amountIssue
    if (!validDate(values.date) || values.date < today) bad.date = 'Choose today or a future date up to 2100.'
    if (Object.keys(bad).length) {
      setErrors(bad)
      requestAnimationFrame(()=>document.querySelector('dialog [aria-invalid="true"]')?.focus())
      return
    }
    // Editing a name or amount must not move a 31st renewal to the 28th.
    const keep = item && item.cycle === values.cycle && nextDue(item,today) === values.date
    editService({ id:item?.id ?? crypto.randomUUID(), name:values.name.trim(), cost, cycle:values.cycle,
      anchor:keep ? item.anchor : values.date, category:values.category, paused:values.paused })
  }
  return <form onSubmit={submit} noValidate>
    <Field label="Service name" placeholder="e.g. Spotify" {...field('name')} maxLength={48} required/>
    <div className="pair">
      <Field label="Price (AUD)" inputMode="decimal" placeholder="0.00" {...field('price')} required/>
      <Field label="Billing cycle" {...field('cycle')} options={['Monthly','Yearly']}/>
    </div>
    <div className="pair">
      <Field label="Category" {...field('category')} options={categories}/>
      <Field label="Next renewal" type="date" min={today} max="2100-12-31" {...field('date')} required/>
    </div>
    <label className="check"><input type="checkbox" checked={values.paused} onChange={e=>change({...values,paused:e.target.checked})}/> Pause tracking</label>
    <small>Pausing excludes the plan from totals. It does not change your account with the provider.</small>
    <Actions submit={item?'Save changes':'Add subscription'}>
      {item && <button type="button" className="icon negative" aria-label="Delete subscription" onClick={()=>open({type:'delete',item})}><Icon name="Trash2"/></button>}
    </Actions>
  </form>
}
export function BudgetForm({full = false}) {
  const { budget, user, update } = useOrbit()
  const [name,setName] = useState(user)
  const [amount,setAmount] = useState((budget/100).toFixed(2))
  const [tried,attempt] = useState(false)
  function save(event) {
    event.preventDefault()
    attempt(true)
    if (name.trim() && parsePrice(amount)) {
      update({ budget:parsePrice(amount), user:name.trim() }, full?'Settings saved':'Budget updated')
      attempt(false)
    }
  }
  return <form onSubmit={save} noValidate>
    {full && <Field label="Display name" value={name} onChange={e=>setName(e.target.value)}
      error={tried && !name.trim() && 'Enter a display name.'} maxLength={48} required/>}
    <Field label="Monthly budget (AUD)" inputMode="decimal" value={amount}
      error={tried && !parsePrice(amount) && amountIssue} onChange={e=>setAmount(e.target.value)} required/>
    <small>Orbit compares this limit with the monthly average of your active plans.</small>
    {full ? <button className="primary">Save settings</button> : <Actions submit="Save budget"/>}
  </form>
}

export function Dialog() {
  const { dialog, open, services, update, reset, today } = useOrbit()
  const ref = useRef(null)
  const { type, item } = dialog
  useEffect(()=>{
    const node = ref.current
    const previous = document.activeElement
    node.showModal()
    node.querySelector('input')?.focus()
    return () => {
      node.close()
      if (previous?.isConnected) previous.focus()
      else document.getElementById('content')?.focus()
    }
  },[])
  const titles = { add:'Add subscription', edit:'Edit subscription', delete:'Delete subscription?',
    budget:'Edit monthly budget', reset:'Restore sample data?', reminders:'Next 7 days', period:dialog.title }
  return <dialog aria-labelledby="dialog-title" ref={ref} onCancel={e=>{e.preventDefault();open(null)}}
    onClick={e=>{if(e.target===e.currentTarget) open(null)}}>
    <div className="dialog-body">
      <div className="section-head"><h2 id="dialog-title">{titles[type]}</h2>
        <button className="icon" onClick={()=>open(null)} aria-label="Close dialog"><Icon name="X"/></button>
      </div>
      {(type==='add'||type==='edit') && <ServiceForm item={item}/>}
      {type==='budget' && <BudgetForm/>}
      {type==='reminders' && <RenewalList items={payments(services,today,addDays(today,7))} dates/>}
      {type==='period' && <><div className="amount">{money(dialog.total)}</div><RenewalList items={dialog.items} dates/></>}
      {type==='delete' && <form onSubmit={e=>{
        e.preventDefault()
        update({services:services.filter(s=>s.id!==item.id)},'Subscription deleted')
      }}>
        <p>Remove <strong>{item.name}</strong> from Orbit? This cannot be undone. It does not cancel billing with the provider.</p>
        <Actions submit="Delete" danger/>
      </form>}
      {type==='reset' && <form onSubmit={e=>{e.preventDefault();reset()}}>
        <p>This replaces your subscriptions, budget and preferences with the original sample workspace in this browser.</p>
        <Actions submit="Restore" danger/>
      </form>}
    </div>
  </dialog>
}