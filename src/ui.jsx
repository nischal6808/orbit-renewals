import React from 'react'
import icons from './icons.js'
import { daysBetween, formatDate, money } from './billing.js'
import { useOrbit } from './store.jsx'

export function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name].map(([tag, attrs], i) => React.createElement(tag, { ...attrs, key: i }))}
  </svg>
}

const marks = {
  spotify: ['#1ed760', <path d="M7 12Q17 8 26 13 M8 17Q17 14 25 18 M9 22Q16 19 23 23" fill="none" stroke="#101b17" strokeWidth="2.6" strokeLinecap="round"/>],
  netflix: ['#131316', <><path d="M10 5h5v22h-5zM19 5h5v22h-5z" fill="#b20710"/><path d="M10 5h5l9 22h-5z" fill="#ff1829"/></>],
  figma: ['#202025', <><circle cx="13" cy="9" r="4" fill="#ff5030"/><circle cx="21" cy="9" r="4" fill="#ff8681"/><path d="M13 5h4v8h-4" fill="#ff5030"/><path d="M17 5h4v8h-4" fill="#ff8681"/><circle cx="21" cy="17" r="4" fill="#16b9fc"/><path d="M17 13h-4a4 4 0 0 0 0 8h4" fill="#ad68ff"/><path d="M17 21h-4a4 4 0 1 0 4 4" fill="#12d89a"/></>],
  icloud: ['#e3f2ff', <path fill="#3196ff" d="M10 25a6 6 0 1 1 0-12 8 8 0 0 1 15 2 5 5 0 1 1 0 10Z"/>],
  youtube: ['#ff1423', <path d="M13 10v14l12-7z" fill="white"/>],
  adobe: ['#f93924', <path fill="white" d="M5 26 14 6h6l9 20h-6L17 12l-6 14Zm9-2 3-6 4 9h-5Z"/>],
  notion: ['#fff','N','#121212'], google: ['#f5f9ff','G','#2d7bef'], strava: ['#fa550b','S'], dropbox: ['#1268ff','D'],
  canva: ['#08aaba','C'], headspace: ['#ff8c3a','H']
}
export function Mark({ name }) {
  const key = name.toLowerCase().split(/[ +]/)[0]
  const [background, image, color] = Object.hasOwn(marks, key) ? marks[key] : ['#6d54ca',name.slice(0,1).toUpperCase()]
  return <span aria-hidden="true" className={'mark ' + (key === 'spotify' ? 'round' : '')} style={{background,color}}>
    {typeof image === 'string' ? image : <svg viewBox="0 0 34 34">{image}</svg>}
  </span>
}
export function Pick({label, value, change, options}) {
  return <label className="select-wrap"><span className="sr">{label}</span>
    <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
      {options.map(v => <option key={v}>{v}</option>)}
    </select><Icon name="ChevronDown" size={16}/>
  </label>
}
export function Empty({children}) {
  return <div className="empty"><Icon name="FolderOpen" size={31}/><p>{children}</p></div>
}
export function RenewalList({ items, dates = false }) {
  const { today, open } = useOrbit()
  if (!items.length) return <Empty>No renewals in this period.</Empty>
  return <div className="renewals">
    {items.map(item => {
      const days = daysBetween(today, item.date)
      const due = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days'
      return <button key={item.id + item.date} className="renewal" onClick={() => open({type:'edit',item})}>
        <Mark name={item.name}/><span className="grow ellipsis"><strong>{item.name}</strong>
          <small>{dates ? formatDate(item.date, {day:'numeric',month:'short',year:'numeric'}) : due}</small>
        </span><b>{money(item.cost)}</b>
      </button>
    })}
  </div>
}
export function SectionHead({title, children}) {
  return <div className="section-head"><h2>{title}</h2>{children}</div>
}