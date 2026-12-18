import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Workspace, useOrbit } from './store.jsx'
import { Overview, Insights } from './overview.jsx'
import { Calendar } from './calendar.jsx'
import { Subscriptions } from './subscriptions.jsx'
import { Dialog, BudgetForm } from './forms.jsx'
import { Icon, SectionHead } from './ui.jsx'
import { formatDate, addDays } from './billing.js'

function Settings() {
  const { dark, open, update, budget, user } = useOrbit()
  return <div className="settings">
    <section className="panel">
      <SectionHead title="Your workspace"/>
      <BudgetForm full key={budget + user}/>
    </section>
    <div>
      <section className="panel">
        <SectionHead title="Appearance"/>
        <button className="secondary" aria-pressed={dark} onClick={() => update({dark:!dark},'Theme updated')}>
          <Icon name={dark?'Sun':'Moon'} size={18}/> {dark?'Switch to light mode':'Switch to dark mode'}
        </button>
      </section>
      <section className="panel">
        <SectionHead title="Local data"/>
        <p>This demo starts with fictional subscriptions. Changes stay in this browser and clearing site data removes them. Prices are in Australian dollars.</p>
        <p>Orbit does not connect to bank accounts or subscription providers. Avoid entering sensitive details.</p>
        <button className="secondary" onClick={()=>open({type:'reset'})}><Icon name="RotateCcw" size={17}/> Restore sample data</button>
      </section>
    </div>
  </div>
}

const pages = {
  overview:['Overview','LayoutDashboard',Overview],
  subscriptions:['Subscriptions','Layers',Subscriptions,'Search and manage your recurring services.'],
  calendar:['Calendar','CalendarDays',Calendar,'Plan for upcoming renewals.'],
  insights:['Insights','ChartNoAxesColumn',Insights,'Explore where your subscription budget goes.'],
  settings:['Settings','Settings',Settings,'Manage your profile, budget and preferences.']
}
function getPage() {
  const key = location.hash.slice(2)
  return Object.hasOwn(pages,key) ? key : 'overview'
}
function Logo() {
  return <a className="brand" href="#/overview"><img src="./orbit.svg" alt="" width="40"/>Orbit</a>
}
function Navigation({page}) {
  const { user, dark, update } = useOrbit()
  const initials = user.trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()
  return <aside>
    <Logo/>
    <nav aria-label="Main navigation">{Object.entries(pages).map(([key,[label,icon]])=>
      <a aria-label={label} key={key} href={'#/'+key} aria-current={page===key?'page':undefined}><Icon name={icon}/>{label}</a>)}
    </nav>
    <div className="side-bottom">
      <button className="theme" aria-label="Dark mode" onClick={()=>update({dark:!dark},'Theme updated')} aria-pressed={dark}>
        <Icon name={dark?'Sun':'Moon'}/>Dark mode<span className="switch"/>
      </button>
      <a aria-label="Profile settings" className="profile" href="#/settings"><span className="avatar">{initials}</span>
        <span className="ellipsis grow"><strong>{user}</strong><small>Personal workspace</small></span>
      </a>
    </div>
  </aside>
}
function App() {
  const { today, upcoming, dialog, open } = useOrbit()
  const [page,setPage] = useState(getPage)
  const main = useRef(null)
  const [title,,View,subtitle] = pages[page]
  useEffect(()=>{
    const route = () => {
      open(null)
      setPage(getPage())
      window.scrollTo(0,0)
      main.current.focus({preventScroll:true})
    }
    window.addEventListener('hashchange',route)
    return () => window.removeEventListener('hashchange',route)
  },[open])
  useEffect(()=>{document.title = title+' · Orbit'},[title])
  return <>
    <a className="skip" href="#content" onClick={e=>{e.preventDefault();main.current.focus()}}>Skip to content</a>
    <Navigation page={page}/>
    <main tabIndex="-1" ref={main} id="content">
      <div className="container">
        <div className="mobile-logo"><Logo/></div>
        <header>
          <div><h1>{title}</h1><p>{subtitle || formatDate(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div>
          <div className="row">
            <button className="icon bell" aria-label="Renewals in the next 7 days" onClick={()=>open({type:'reminders'})}>
              <Icon name="Bell"/>{upcoming[0]?.date < addDays(today,7) && <i/>}
            </button>
            <button className="primary add" aria-label="Add subscription" onClick={()=>open({type:'add'})}>
              <Icon name="Plus" size={19}/>Add<span>subscription</span>
            </button>
          </div>
        </header>
        <View/>
      </div>
    </main>
    {dialog && <Dialog key={dialog.type} />}
  </>
}
createRoot(document.getElementById('root')).render(<Workspace><App/></Workspace>)