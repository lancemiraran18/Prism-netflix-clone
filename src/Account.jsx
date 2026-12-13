import React from 'react'
import {User, Lock, ShieldCheck, Save, LogOut, Trash2} from 'lucide-react'
import {sb, url, ok, put, useRun} from './lib'
import Drop, {Note} from './Drop'
export default function Account({user, me, reload}) {
  const {msg, busy, run} = useRun()
  if (!me) return <div className="profile"><div className="banner sk"/><div className="panels">{['h-drop', 'h-in'].map(c => <div key={c} className="panel"><h3 className="sk">&nbsp;</h3><div className="sk h-in"/><div className={'sk ' + c}/></div>)}</div><div className="actions"><span className="btn sk">Save changes</span></div></div>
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
  return <form className="profile" onSubmit={save}>
    <header className="banner">{me.avatar ? <img className="avatar big" src={url(me.avatar)} alt="Your photo"/> : <span className="avatar big">{(me.name || '?')[0].toUpperCase()}</span>}
      <div><h1>{me.name}</h1><p>{user.email || user.phone}</p><b className="badge">{me.is_admin ? <><ShieldCheck/>Admin</> : <><User/>Viewer</>}</b></div></header>
    <div className="panels"><section className="panel"><h3><User/>Profile</h3><label className="field">Display name<input name="name" defaultValue={me.name} required/></label><Drop key={me.avatar} name="avatar" label="Profile photo" accept="image/*" hint="an image, JPG or PNG"/></section>
      <section className="panel"><h3><Lock/>Sign-in and security</h3><label className="field">Email<input name="email" type="email" defaultValue={user.email}/></label><label className="field">New password<input name="password" type="password" minLength="6" placeholder="Leave blank to keep"/></label></section></div>
    <Note m={msg}/><div className="actions"><button className="btn" disabled={busy}><Save/>{busy ? 'Saving now' : 'Save changes'}</button><button type="button" className="ghost" onClick={() => sb.auth.signOut()}><LogOut/>Sign out</button></div>
    {!me.is_admin && <section className="panel zone"><div><h3>Delete account</h3><p>Permanent. You cannot undo this.</p></div><button type="button" className="danger" onClick={remove}><Trash2/>Delete forever</button></section>}
  </form>
}
