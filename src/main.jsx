import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import './style.css'
const sb = createClient('https://bnsdlvnsgwhaoemuswfq.supabase.co', 'sb_publishable_-mU0KjxduZl80IGlAIY2bQ_pDOnOdWs')
const url = p => sb.storage.from('images').getPublicUrl(p).data.publicUrl
const ok = ({data, error}) => { if (error) throw error; return data }
const put = async (bucket, uid, file) => { const path = `${uid}/${crypto.randomUUID()}.${file.name.split('.').pop()}`; ok(await sb.storage.from(bucket).upload(path, file)); return path }
const all = async () => ok(await sb.from('videos').select('*').order('created_at', {ascending: false}))

function useRun() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const run = async (fn, done = '') => { setBusy(true); setMsg(''); try { setMsg(await fn() || done) } catch (e) { setMsg('Error: ' + e.message) } setBusy(false) }
  return {msg, busy, run}
}

function Auth() {
  const [phone, setPhone] = useState(false), [sent, setSent] = useState(false), [f, setF] = useState({})
  const {msg, busy, run} = useRun()
  const field = (k, p) => <input required aria-label={p.placeholder} value={f[k] || ''} onChange={e => setF({...f, [k]: e.target.value})} {...p}/>
  const submit = e => { e.preventDefault(); const isNew = e.nativeEvent.submitter?.value === 'new'; run(async () => {
    if (!phone) { const a = {email: f.email, password: f.password}; const d = ok(await (isNew ? sb.auth.signUp(a) : sb.auth.signInWithPassword(a))); return d.session ? '' : 'Confirm your email now, then sign in.' }
    if (sent) return void ok(await sb.auth.verifyOtp({phone: f.phone, token: f.code, type: 'sms'}))
    ok(await sb.auth.signInWithOtp({phone: f.phone})); setSent(true); return 'Code sent. Enter it now, it expires soon.'
  })}
  return <div className="auth"><form className="form" onSubmit={submit}>
    <h1 className="logo">Prism</h1>
    <button type="button" className="ghost" onClick={() => run(async () => void ok(await sb.auth.signInWithOAuth({provider: 'google', options: {redirectTo: location.origin}})))}>Continue with Google</button>
    {phone ? <>{field('phone', {type: 'tel', placeholder: 'Phone, e.g. +639171234567'})}{sent && field('code', {inputMode: 'numeric', autoComplete: 'one-time-code', placeholder: '6-digit code'})}<button disabled={busy}>{sent ? 'Verify code' : 'Send code'}</button></>
    : <>{field('email', {type: 'email', placeholder: 'Email'})}{field('password', {type: 'password', minLength: 6, placeholder: 'Password'})}<button disabled={busy}>Sign in</button><button className="ghost" value="new" disabled={busy}>Create account</button></>}
    <button type="button" className="ghost" onClick={() => {setPhone(!phone); setSent(false)}}>{phone ? 'Use email' : 'Use phone number'}</button>
    <p role="status">{msg}</p></form></div>
}

const Card = ({v}) => <a className="card" href={'#/watch/' + v.id}><div className="thumb"><img src={url(v.poster)} alt="" loading="lazy"/></div><h3>{v.title}</h3><p>{v.tags.map(t => '#' + t).join(' ') || v.kind}</p></a>
const HomeSkeleton = () => <><div className="hero sk"/><div className="search sk"/><div className="chips">{[1,2,3].map(i => <span key={i} className="chip sk">Loading</span>)}</div><div className="grid">{[...Array(8)].map((_, i) => <div key={i} className="card"><div className="thumb sk"/><h3 className="sk">&nbsp;</h3><p className="sk">&nbsp;</p></div>)}</div></>

function Home() {
  const [list, setList] = useState(), [q, setQ] = useState(''), [tag, setTag] = useState(''), [err, setErr] = useState('')
  useEffect(() => { all().then(setList, e => setErr(e.message)) }, [])
  if (err) return <p role="alert">Error: {err}. Reload now.</p>
  if (!list) return <HomeSkeleton/>
  if (!list.length) return <p>No videos yet. Admin uploads will show here.</p>
  const h = list[0], tags = ['movie', 'video', ...new Set(list.flatMap(v => v.tags))]
  const shown = list.filter(v => (!tag || v.kind === tag || v.tags.includes(tag)) && (v.title + ' ' + v.tags.join(' ')).toLowerCase().includes(q.toLowerCase().replace('#', '')))
  return <><a className="hero" href={'#/watch/' + h.id} style={{backgroundImage: `url(${url(h.poster)})`}}><div><h1>{h.title}</h1><p>{h.caption}</p><span className="btn">Play now</span></div></a>
    <input className="search" type="search" aria-label="Search" placeholder="Search title or #tag" value={q} onChange={e => setQ(e.target.value)}/>
    <div className="chips">{['', ...tags].map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t || 'All'}</button>)}</div>
    <div className="grid">{shown.map(v => <Card key={v.id} v={v}/>)}</div>{!shown.length && <p>No match. Try another word.</p>}</>
}

function Watch({id}) {
  const [v, setV] = useState(), {msg, run} = useRun()
  useEffect(() => { setV(); run(async () => { const d = ok(await sb.from('videos').select('*').eq('id', id).single()); const s = ok(await sb.storage.from('videos').createSignedUrl(d.video, 14400)); setV({...d, src: s.signedUrl}) }) }, [id])
  if (msg) return <p role="alert">{msg}</p>
  const c = v ? '' : 'sk'
  return <article>{v ? <video className="screen" src={v.src} poster={url(v.poster)} controls playsInline/> : <div className="screen sk"/>}
    <h1 className={c}>{v?.title || '\u00a0'}</h1><p className={c}>{v?.caption || '\u00a0'}</p><p className={c}>{v?.tags.map(t => '#' + t).join(' ') || '\u00a0'}</p></article>
}

function Account({user, me, reload}) {
  const {msg, busy, run} = useRun()
  if (!me) return <div className="form"><h1 className="sk">&nbsp;</h1><div className="avatar big sk"/>{[1,2,3,4,5].map(i => <div key={i} className="search sk"/>)}</div>
  const save = e => { e.preventDefault(); const f = new FormData(e.target); run(async () => {
    const patch = {name: f.get('name')}, file = f.get('avatar'), up = {}
    if (file.size) patch.avatar = await put('images', user.id, file)
    ok(await sb.from('profiles').update(patch).eq('id', user.id))
    if (f.get('email') && f.get('email') !== user.email) up.email = f.get('email')
    if (f.get('password')) up.password = f.get('password')
    if (Object.keys(up).length) ok(await sb.auth.updateUser(up))
    await reload(); return up.email ? 'Saved. Confirm the new email now.' : 'Saved'
  })}
  const remove = () => confirm('Delete your account PERMANENTLY? This cannot be undone.') && run(async () => {
    const files = ok(await sb.storage.from('images').list(user.id))
    if (files.length) ok(await sb.storage.from('images').remove(files.map(o => `${user.id}/${o.name}`)))
    ok(await sb.rpc('delete_me')); await sb.auth.signOut({scope: 'local'})
  })
  return <form className="form" onSubmit={save}><h1>Your account</h1>
    {me.avatar ? <img className="avatar big" src={url(me.avatar)} alt="Your photo"/> : <div className="avatar big"/>}
    <label>Name<input name="name" defaultValue={me.name} required/></label>
    <label>Photo<input name="avatar" type="file" accept="image/*"/></label>
    <label>Email<input name="email" type="email" defaultValue={user.email}/></label>
    <label>New password<input name="password" type="password" minLength="6"/></label>
    <button disabled={busy}>Save changes</button><button type="button" className="ghost" onClick={() => sb.auth.signOut()}>Sign out</button>
    {!me.is_admin && <button type="button" className="danger" onClick={remove}>Delete forever</button>}<p role="status">{msg}</p></form>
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
  return <><form className="form" onSubmit={add}><h1>Upload</h1>
    <label>Title<input name="title" required/></label><label>Caption<textarea name="caption" rows="3"/></label>
    <label>Hashtags<input name="tags" placeholder="#action #drama"/></label>
    <label>Type<select name="kind"><option value="movie">Movie</option><option value="video">Video</option></select></label>
    <label>Poster (16:9)<input name="poster" type="file" accept="image/*" required/></label>
    <label>Video (MP4, 24 fps+)<input name="video" type="file" accept="video/mp4,video/webm" required/></label>
    <button disabled={busy}>{busy ? 'Working, stay here' : 'Publish'}</button><p role="status">{msg}</p></form>
    {!list ? [1,2,3].map(i => <div key={i} className="row sk">&nbsp;</div>) : list.map(v => <div key={v.id} className="row"><span>{v.title}</span><button className="danger" onClick={() => del(v)}>Delete</button></div>)}</>
}

function App() {
  const [s, setS] = useState(), [me, setMe] = useState(), [hash, setHash] = useState(location.hash)
  useEffect(() => { addEventListener('hashchange', () => { setHash(location.hash); scrollTo(0, 0) }); sb.auth.onAuthStateChange((_, x) => setS(x)) }, [])
  const reload = async () => setMe(ok(await sb.from('profiles').select('*').eq('id', s.user.id).single()))
  useEffect(() => { setMe(); if (s) reload() }, [s?.user.id])
  if (s === null) return <Auth/>
  const [, page, id] = hash.split('/')
  return <><nav><a className="logo" href="#/">Prism</a><span>{me?.is_admin && <a href="#/admin">Upload</a>}<a href="#/account" aria-label="Account">{me?.avatar ? <img className="avatar" src={url(me.avatar)} alt=""/> : <div className="avatar"/>}</a></span></nav>
    <main key={hash}>{!s ? <HomeSkeleton/> : page === 'watch' ? <Watch id={id}/> : page === 'account' ? <Account user={s.user} me={me} reload={reload}/> : page === 'admin' && me?.is_admin ? <Admin user={s.user}/> : <Home/>}</main></>
}
createRoot(document.getElementById('root')).render(<App/>)import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import './style.css'
const sb = createClient('https://bnsdlvnsgwhaoemuswfq.supabase.co', 'sb_publishable_-mU0KjxduZl80IGlAIY2bQ_pDOnOdWs')const url = p => sb.storage.from('images').getPublicUrl(p).data.publicUrl
const ok = ({data, error}) => { if (error) throw error; return data }
const put = async (bucket, uid, file) => { const path = `${uid}/${crypto.randomUUID()}.${file.name.split('.').pop()}`; ok(await sb.storage.from(bucket).upload(path, file)); return path }
const all = async () => ok(await sb.from('videos').select('*').order('created_at', {ascending: false}))

function useRun() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const run = async (fn, done = '') => { setBusy(true); setMsg(''); try { setMsg(await fn() || done) } catch (e) { setMsg('Error: ' + e.message) } setBusy(false) }
  return {msg, busy, run}
}

function Auth() {
  const [phone, setPhone] = useState(false), [sent, setSent] = useState(false), [f, setF] = useState({})
  const {msg, busy, run} = useRun()
  const field = (k, p) => <input required aria-label={p.placeholder} value={f[k] || ''} onChange={e => setF({...f, [k]: e.target.value})} {...p}/>
  const submit = e => { e.preventDefault(); const isNew = e.nativeEvent.submitter?.value === 'new'; run(async () => {
    if (!phone) { const a = {email: f.email, password: f.password}; const d = ok(await (isNew ? sb.auth.signUp(a) : sb.auth.signInWithPassword(a))); return d.session ? '' : 'Confirm your email now, then sign in.' }
    if (sent) return void ok(await sb.auth.verifyOtp({phone: f.phone, token: f.code, type: 'sms'}))
    ok(await sb.auth.signInWithOtp({phone: f.phone})); setSent(true); return 'Code sent. Enter it now, it expires soon.'
  })}
  return <div className="auth"><form className="form" onSubmit={submit}>
    <h1 className="logo">Prism</h1>
    <button type="button" className="ghost" onClick={() => run(async () => void ok(await sb.auth.signInWithOAuth({provider: 'google', options: {redirectTo: location.origin}})))}>Continue with Google</button>
    {phone ? <>{field('phone', {type: 'tel', placeholder: 'Phone, e.g. +639171234567'})}{sent && field('code', {inputMode: 'numeric', autoComplete: 'one-time-code', placeholder: '6-digit code'})}<button disabled={busy}>{sent ? 'Verify code' : 'Send code'}</button></>
    : <>{field('email', {type: 'email', placeholder: 'Email'})}{field('password', {type: 'password', minLength: 6, placeholder: 'Password'})}<button disabled={busy}>Sign in</button><button className="ghost" value="new" disabled={busy}>Create account</button></>}
    <button type="button" className="ghost" onClick={() => {setPhone(!phone); setSent(false)}}>{phone ? 'Use email' : 'Use phone number'}</button>
    <p role="status">{msg}</p></form></div>
}

const Card = ({v}) => <a className="card" href={'#/watch/' + v.id}><div className="thumb"><img src={url(v.poster)} alt="" loading="lazy"/></div><h3>{v.title}</h3><p>{v.tags.map(t => '#' + t).join(' ') || v.kind}</p></a>
const HomeSkeleton = () => <><div className="hero sk"/><div className="search sk"/><div className="chips">{[1,2,3].map(i => <span key={i} className="chip sk">Loading</span>)}</div><div className="grid">{[...Array(8)].map((_, i) => <div key={i} className="card"><div className="thumb sk"/><h3 className="sk">&nbsp;</h3><p className="sk">&nbsp;</p></div>)}</div></>

function Home() {
  const [list, setList] = useState(), [q, setQ] = useState(''), [tag, setTag] = useState(''), [err, setErr] = useState('')
  useEffect(() => { all().then(setList, e => setErr(e.message)) }, [])
  if (err) return <p role="alert">Error: {err}. Reload now.</p>
  if (!list) return <HomeSkeleton/>
  if (!list.length) return <p>No videos yet. Admin uploads will show here.</p>
  const h = list[0], tags = ['movie', 'video', ...new Set(list.flatMap(v => v.tags))]
  const shown = list.filter(v => (!tag || v.kind === tag || v.tags.includes(tag)) && (v.title + ' ' + v.tags.join(' ')).toLowerCase().includes(q.toLowerCase().replace('#', '')))
  return <><a className="hero" href={'#/watch/' + h.id} style={{backgroundImage: `url(${url(h.poster)})`}}><div><h1>{h.title}</h1><p>{h.caption}</p><span className="btn">Play now</span></div></a>
    <input className="search" type="search" aria-label="Search" placeholder="Search title or #tag" value={q} onChange={e => setQ(e.target.value)}/>
    <div className="chips">{['', ...tags].map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t || 'All'}</button>)}</div>
    <div className="grid">{shown.map(v => <Card key={v.id} v={v}/>)}</div>{!shown.length && <p>No match. Try another word.</p>}</>
}

function Watch({id}) {
  const [v, setV] = useState(), {msg, run} = useRun()
  useEffect(() => { setV(); run(async () => { const d = ok(await sb.from('videos').select('*').eq('id', id).single()); const s = ok(await sb.storage.from('videos').createSignedUrl(d.video, 14400)); setV({...d, src: s.signedUrl}) }) }, [id])
  if (msg) return <p role="alert">{msg}</p>
  const c = v ? '' : 'sk'
  return <article>{v ? <video className="screen" src={v.src} poster={url(v.poster)} controls playsInline/> : <div className="screen sk"/>}
    <h1 className={c}>{v?.title || '\u00a0'}</h1><p className={c}>{v?.caption || '\u00a0'}</p><p className={c}>{v?.tags.map(t => '#' + t).join(' ') || '\u00a0'}</p></article>
}

function Account({user, me, reload}) {
  const {msg, busy, run} = useRun()
  if (!me) return <div className="form"><h1 className="sk">&nbsp;</h1><div className="avatar big sk"/>{[1,2,3,4,5].map(i => <div key={i} className="search sk"/>)}</div>
  const save = e => { e.preventDefault(); const f = new FormData(e.target); run(async () => {
    const patch = {name: f.get('name')}, file = f.get('avatar'), up = {}
    if (file.size) patch.avatar = await put('images', user.id, file)
    ok(await sb.from('profiles').update(patch).eq('id', user.id))
    if (f.get('email') && f.get('email') !== user.email) up.email = f.get('email')
    if (f.get('password')) up.password = f.get('password')
    if (Object.keys(up).length) ok(await sb.auth.updateUser(up))
    await reload(); return up.email ? 'Saved. Confirm the new email now.' : 'Saved'
  })}
  const remove = () => confirm('Delete your account PERMANENTLY? This cannot be undone.') && run(async () => {
    const files = ok(await sb.storage.from('images').list(user.id))
    if (files.length) ok(await sb.storage.from('images').remove(files.map(o => `${user.id}/${o.name}`)))
    ok(await sb.rpc('delete_me')); await sb.auth.signOut({scope: 'local'})
  })
  return <form className="form" onSubmit={save}><h1>Your account</h1>
    {me.avatar ? <img className="avatar big" src={url(me.avatar)} alt="Your photo"/> : <div className="avatar big"/>}
    <label>Name<input name="name" defaultValue={me.name} required/></label>
    <label>Photo<input name="avatar" type="file" accept="image/*"/></label>
    <label>Email<input name="email" type="email" defaultValue={user.email}/></label>
    <label>New password<input name="password" type="password" minLength="6"/></label>
    <button disabled={busy}>Save changes</button><button type="button" className="ghost" onClick={() => sb.auth.signOut()}>Sign out</button>
    {!me.is_admin && <button type="button" className="danger" onClick={remove}>Delete forever</button>}<p role="status">{msg}</p></form>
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
  return <><form className="form" onSubmit={add}><h1>Upload</h1>
    <label>Title<input name="title" required/></label><label>Caption<textarea name="caption" rows="3"/></label>
    <label>Hashtags<input name="tags" placeholder="#action #drama"/></label>
    <label>Type<select name="kind"><option value="movie">Movie</option><option value="video">Video</option></select></label>
    <label>Poster (16:9)<input name="poster" type="file" accept="image/*" required/></label>
    <label>Video (MP4, 24 fps+)<input name="video" type="file" accept="video/mp4,video/webm" required/></label>
    <button disabled={busy}>{busy ? 'Working, stay here' : 'Publish'}</button><p role="status">{msg}</p></form>
    {!list ? [1,2,3].map(i => <div key={i} className="row sk">&nbsp;</div>) : list.map(v => <div key={v.id} className="row"><span>{v.title}</span><button className="danger" onClick={() => del(v)}>Delete</button></div>)}</>
}

function App() {
  const [s, setS] = useState(), [me, setMe] = useState(), [hash, setHash] = useState(location.hash)
  useEffect(() => { addEventListener('hashchange', () => { setHash(location.hash); scrollTo(0, 0) }); sb.auth.onAuthStateChange((_, x) => setS(x)) }, [])
  const reload = async () => setMe(ok(await sb.from('profiles').select('*').eq('id', s.user.id).single()))
  useEffect(() => { setMe(); if (s) reload() }, [s?.user.id])
  if (s === null) return <Auth/>
  const [, page, id] = hash.split('/')
  return <><nav><a className="logo" href="#/">Prism</a><span>{me?.is_admin && <a href="#/admin">Upload</a>}<a href="#/account" aria-label="Account">{me?.avatar ? <img className="avatar" src={url(me.avatar)} alt=""/> : <div className="avatar"/>}</a></span></nav>
    <main key={hash}>{!s ? <HomeSkeleton/> : page === 'watch' ? <Watch id={id}/> : page === 'account' ? <Account user={s.user} me={me} reload={reload}/> : page === 'admin' && me?.is_admin ? <Admin user={s.user}/> : <Home/>}</main></>
}
createRoot(document.getElementById('root')).render(<App/>)
