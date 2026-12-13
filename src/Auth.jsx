import React, {useState} from 'react'
import {Clapperboard, Film, Hash, MonitorSmartphone, Mail, Lock, Phone, KeyRound, Eye, EyeOff, Globe, LogIn} from 'lucide-react'
import {sb, ok, useRun} from './lib'
import {Note} from './Drop'
export default function Auth() {
  const [phone, setPhone] = useState(false), [isNew, setNew] = useState(false), [sent, setSent] = useState(false), [show, setShow] = useState(false), [f, setF] = useState({})
  const {msg, busy, run} = useRun()
  const field = (k, Icon, label, p) => <label className="field">{label}<span className="iconin"><Icon/><input required value={f[k] || ''} onChange={e => setF({...f, [k]: e.target.value})} {...p}/>
    {k === 'password' && <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff/> : <Eye/>}</button>}</span></label>
  const seg = (v, set, a, b) => <div className="seg">{[a, b].map((x, i) => <button type="button" key={x} aria-pressed={v === !!i} onClick={() => {set(!!i); setSent(false)}}>{x}</button>)}</div>
  const submit = e => { e.preventDefault(); run(async () => {
    if (!phone) { const a = {email: f.email, password: f.password}; const d = ok(await (isNew ? sb.auth.signUp(a) : sb.auth.signInWithPassword(a))); return d.session ? '' : 'Confirm your email now, then sign in.' }
    if (sent) return void ok(await sb.auth.verifyOtp({phone: f.phone, token: f.code, type: 'sms'}))
    ok(await sb.auth.signInWithOtp({phone: f.phone})); setSent(true); return 'Code sent. Enter it now, it expires soon.'
  })}
  return <div className="auth"><section className="pitch"><h2 className="logo"><Clapperboard size={32}/>Prism</h2><h1>Your movies, on every screen.</h1>
    <ul><li><Film/>Movies and videos in one place</li><li><Hash/>Find anything by hashtag</li><li><MonitorSmartphone/>Phone, tablet and PC</li></ul><div className="art" aria-hidden="true"><i/><i/><i/></div></section>
    <form className="form" onSubmit={submit}><h1>{isNew && !phone ? 'Create account' : 'Welcome back'}</h1>
      {seg(phone, setPhone, 'Email', 'Phone')}
      {phone ? <>{field('phone', Phone, 'Phone number', {type: 'tel', placeholder: '+639171234567'})}{sent && field('code', KeyRound, '6-digit code', {inputMode: 'numeric', autoComplete: 'one-time-code'})}</>
        : <>{field('email', Mail, 'Email', {type: 'email', autoComplete: 'email'})}{field('password', Lock, 'Password', {type: show ? 'text' : 'password', minLength: 6, autoComplete: isNew ? 'new-password' : 'current-password'})}</>}
      <button className="btn" disabled={busy}><LogIn/>{busy ? 'Please wait' : phone ? (sent ? 'Verify code' : 'Send code') : isNew ? 'Create account' : 'Sign in'}</button>
      <Note m={msg}/><div className="or">or</div>
      <button type="button" className="google" onClick={() => run(async () => void ok(await sb.auth.signInWithOAuth({provider: 'google', options: {redirectTo: location.origin}})))}><Globe/>Continue with Google</button>
      {!phone && <button type="button" className="ghost" onClick={() => setNew(!isNew)}>{isNew ? 'I have an account' : 'New here? Create account'}</button>}
    </form></div>
}
