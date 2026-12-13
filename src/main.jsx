import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {sb, url, ok, put, useRun} from './lib'
import Auth from './Auth'
import Account from './Account'
import Drop from './Drop'
import './style.css'
import Player from './Player'
import {Clapperboard, Home as HomeIcon, Upload, User, Search, Film, Play, Mail, Phone, Lock, LogOut, Save, Trash2, ArrowLeft, Sparkles} from 'lucide-react'
const all = async () => ok(await sb.from('videos').select('*').order('created_at', {ascending: false}))

const Card = ({v}) => <a className="card" href={'#/watch/' + v.id}><div className="thumb"><img src={url(v.poster)} alt="" loading="lazy"/><span className="over"><Play fill="currentColor"/></span><b className="kind">{v.kind}</b></div><h3>{v.title}</h3><p>{v.tags.map(t => '#' + t).join(' ') || v.kind}</p></a>
const HomeSkeleton = () => <><div className="hero sk"/><div className="search sk"/><div className="chips">{[1,2,3].map(i => <span key={i} className="chip sk">Loading</span>)}</div><div className="grid">{[...Array(8)].map((_, i) => <div key={i} className="card"><div className="thumb sk"/><h3 className="sk">&nbsp;</h3><p className="sk">&nbsp;</p></div>)}</div></>

function Home() {
  const [list, setList] = useState(), [q, setQ] = useState(''), [tag, setTag] = useState(''), [err, setErr] = useState('')
  useEffect(() => { all().then(setList, e => setErr(e.message)) }, [])
  if (err) return <p role="alert">Error: {err}. Reload now.</p>
  if (!list) return <HomeSkeleton/>
  if (!list.length) return <div className="empty"><Film size={56}/><h1>No videos yet</h1><p>Uploads will show here.</p></div>
  const h = list[0], tags = ['movie', 'video', ...new Set(list.flatMap(v => v.tags))]
  const shown = list.filter(v => (!tag || v.kind === tag || v.tags.includes(tag)) && (v.title + ' ' + v.tags.join(' ')).toLowerCase().includes(q.toLowerCase().replace('#', '')))
  return <><a className="hero" href={'#/watch/' + h.id} style={{backgroundImage: `url(${url(h.poster)})`}}><div><b className="badge"><Sparkles/>Just added</b><h1>{h.title}</h1><p>{h.caption}</p><span className="btn"><Play fill="currentColor"/>Play now</span></div></a>
    <label className="find"><Search/><input className="search" type="search" aria-label="Search" placeholder="Search title or #tag" value={q} onChange={e => setQ(e.target.value)}/></label>
    <div className="chips">{['', ...tags].map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t || 'All'}</button>)}</div>
    <div className="grid">{shown.map(v => <Card key={v.id} v={v}/>)}</div>{!shown.length && <p>No match. Try another word.</p>}</>
}

function Watch({id}) {
  const [v, setV] = useState(), {msg, run} = useRun()
  useEffect(() => { setV(); run(async () => { const d = ok(await sb.from('videos').select('*').eq('id', id).single()); const s = ok(await sb.storage.from('videos').createSignedUrl(d.video, 14400)); setV({...d, src: s.signedUrl}) }) }, [id])
  if (msg) return <p role="alert">{msg}</p>
  const c = v ? '' : 'sk'
  return <article><a className="back" href="#/"><ArrowLeft/>Back</a>{v ? <Player key={v.id} src={v.src} poster={url(v.poster)}/> : <div className="screen sk"/>}
    <h1 className={c}>{v?.title || '\u00a0'}</h1><p className={c}>{v?.caption || '\u00a0'}</p><div className="chips">{v?.tags.map(t => <span key={t} className="chip">#{t}</span>)}</div></article>
}

function Admin({user}) {
  const [list, setList] = useState(), {msg, busy, run} = useRun()
  const load = async () => setList(await all())
  useEffect(() => { run(load) }, [])
  const add = e => { e.preventDefault(); const el = e.target, f = new FormData(el); run(async () => {
    const video = await put('videos', user.id, f.get('video')), poster = await put('images', user.id, f.get('poster'))
    ok(await sb.from('videos').insert({title: f.get('title'), caption: f.get('caption'), kind: f.get('kind'), tags: f.get('tags').toLowerCase().split(/[\s,#]+/).filter(Boolean), video, poster}))
    el.reset(); await load(); return 'Published'
  })}
  const del = v => confirm(`Delete "${v.title}" permanently?`) && run(async () => { ok(await sb.from('videos').delete().eq('id', v.id)); await sb.storage.from('videos').remove([v.video]); await sb.storage.from('images').remove([v.poster]); await load() }, 'Deleted')
  return <><form className="form" onSubmit={add}><h1><Upload/>Upload</h1>
    <label>Title<input name="title" required/></label><label>Caption<textarea name="caption" rows="3"/></label>
    <label>Hashtags<input name="tags" placeholder="#action #drama"/></label>
    <label>Type<select name="kind"><option value="movie">Movie</option><option value="video">Video</option></select></label>
    <Drop name="poster" label="Poster (16:9)" accept="image/*" hint="an image, 16:9" required/>
    <Drop name="video" label="Video" accept="video/mp4,video/webm" hint="MP4 or WebM, 24 fps or more" required/>
    <button disabled={busy}>{busy ? 'Working, stay here' : 'Publish'}</button><p role="status">{msg}</p></form>
    {!list ? [1,2,3].map(i => <div key={i} className="row sk">&nbsp;</div>) : list.map(v => <div key={v.id} className="row"><span>{v.title}</span><button className="danger" onClick={() => del(v)}><Trash2/>Delete</button></div>)}</>
}

function App() {
  const [s, setS] = useState(), [me, setMe] = useState(), [hash, setHash] = useState(location.hash)
  useEffect(() => { addEventListener('hashchange', () => { setHash(location.hash); scrollTo(0, 0) }); sb.auth.onAuthStateChange((_, x) => setS(x)) }, [])
  const reload = async () => setMe(ok(await sb.from('profiles').select('*').eq('id', s.user.id).single()))
  useEffect(() => { setMe(); if (s) reload() }, [s?.user.id])
  if (s === null) return <Auth/>
  const [, page, id] = hash.split('/')
  return <><nav><a className="logo" href="#/"><Clapperboard size={30}/>Prism</a><span className="tabs">
    <a href="#/" aria-current={!page ? 'page' : undefined}><HomeIcon/>Home</a>
    {me?.is_admin && <a href="#/admin" aria-current={page === 'admin' ? 'page' : undefined}><Upload/>Upload</a>}
    <a href="#/account" aria-current={page === 'account' ? 'page' : undefined}>{me?.avatar ? <img className="avatar" src={url(me.avatar)} alt=""/> : <User/>}Account</a></span></nav>
    <main key={hash}>{!s ? <HomeSkeleton/> : page === 'watch' ? <Watch id={id}/> : page === 'account' ? <Account user={s.user} me={me} reload={reload}/> : page === 'admin' && me?.is_admin ? <Admin user={s.user}/> : <Home/>}</main></>
}
createRoot(document.getElementById('root')).render(<App/>)
