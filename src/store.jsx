import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import { localToday, makeSample, validModel, monthlyAverage, annualTotal, nextDue } from './billing.js'

const Context = createContext(null)
export const useOrbit = () => useContext(Context)
const storageKey = 'orbit.workspace.v1'

export function Workspace({ children }) {
  const [data, setData] = useState(null)
  const [today, setToday] = useState(localToday)
  const [error, setError] = useState('')
  const [temporary, setTemporary] = useState(false)
  const [dialog, open] = useState(null)
  const [message, notify] = useState('')
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const refresh = () => setToday(localToday())
    const timer = setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => notify(''), 3200)
    return () => clearTimeout(id)
  }, [message])
  useEffect(() => {
    if (data) document.documentElement.dataset.theme = data.dark ? 'dark' : 'light'
  }, [data?.dark])

  function save(model) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(model))
      setTemporary(false)
    } catch { setTemporary(true) }
    setData(model)
  }
  async function getSample(signal) {
    // The downloadable single-file edition embeds the same JSON for offline use.
    const url = window.ORBIT_SAMPLE_URL || './services.json'
    const response = await fetch(url, { signal })
    if (!response.ok) throw Error('Data unavailable')
    return makeSample(await response.json(), localToday())
  }
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setError('')
      let saved
      try { saved = localStorage.getItem(storageKey) } catch { setTemporary(true) }
      if (saved !== null && saved !== undefined) {
        try {
          const model = JSON.parse(saved)
          if (!validModel(model)) throw Error()
          setData(model)
        } catch { setError('saved') }
        return
      }
      try {
        const model = await getSample(controller.signal)
        if (!controller.signal.aborted) save(model)
      } catch { if (!controller.signal.aborted) setError('load') }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  const summary = useMemo(() => {
    if (!data) return null
    const active = data.services.filter(s => !s.paused)
    const upcoming = active.map(s => ({ ...s, date: nextDue(s, today) }))
      .sort((a,b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
    return { active, upcoming, average: monthlyAverage(active), annual: annualTotal(active) }
  }, [data?.services, today])

  async function reset() {
    try {
      const model = await getSample()
      save(model)
      setError('')
      open(null)
      notify('Sample data restored')
    } catch { notify('Could not load the sample. Your existing data is unchanged.') }
  }
  function update(changes, notice) {
    const next = { ...data, ...changes }
    if (!validModel(next)) throw Error('Check your changes.')
    save(next)
    open(null)
    notify(notice)
  }
  function editService(service) {
    const { date, ...record } = service
    const services = data.services
    const exists = services.some(s => s.id === record.id)
    update({ services: exists ? services.map(s => s.id === record.id ? record : s) : [...services, record] },
      exists ? 'Subscription updated' : 'Subscription added')
  }
  if (!data) return <main className="splash">
    <img src="./orbit.svg" alt="Orbit" width="50"/>
    {!error ? <p role="status">Loading your subscriptions…</p> : <>
      <h1>Unable to load subscriptions</h1>
      <p role="alert">{error === 'saved' ? 'The saved data in this browser could not be read.' : 'The sample data could not be loaded. Check your connection and try again.'}</p>
      <button className="primary" onClick={() => retry(n => n + 1)}>Try again</button>
      {error === 'saved' && <button onClick={() => {
        if (window.confirm('Replace the unreadable saved data with sample subscriptions?')) reset()
      }}>Replace saved data</button>}
    </>}
    <p role="status">{message}</p>
  </main>
  return <Context.Provider value={{ ...data, ...summary, today, update, editService, open, dialog, reset, notify }}>
    {temporary && <div role="alert" className="warning">Storage unavailable. Changes will last for this session only.</div>}
    {children}
    <div className={message ? 'toast' : ''} role="status">{message}</div>
  </Context.Provider>
}
