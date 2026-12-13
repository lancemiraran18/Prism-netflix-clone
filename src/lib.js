import {useState} from 'react'
import {createClient} from '@supabase/supabase-js'
export const sb = createClient('https://bnsdlvnsgwhaoemuswfq.supabase.co', 'sb_publishable_-mU0KjxduZl80IGlAIY2bQ_pDOnOdWs')
export const url = p => sb.storage.from('images').getPublicUrl(p).data.publicUrl
export const ok = ({data, error}) => { if (error) throw error; return data }
export const put = async (bucket, uid, file) => { const path = `${uid}/${crypto.randomUUID()}.${file.name.split('.').pop()}`; ok(await sb.storage.from(bucket).upload(path, file)); return path }
export function useRun() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const run = async (fn, done = '') => { setBusy(true); setMsg(''); try { setMsg(await fn() || done) } catch (e) { setMsg('Error: ' + e.message) } setBusy(false) }
  return {msg, busy, run}
}

