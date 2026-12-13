import React, {useEffect, useRef, useState} from 'react'
import {UploadCloud, Film, X} from 'lucide-react'
export const Note = ({m}) => m ? <p className={'msg' + (m.startsWith('Error') ? ' bad' : '')} role="status">{m}</p> : null
export default function Drop({label, hint, accept, name, required}) {
  const input = useRef(), [file, setFile] = useState(), [hot, setHot] = useState(false), [err, setErr] = useState(''), [preview, setPreview] = useState('')
  useEffect(() => { if (!file?.type.startsWith('image/')) return setPreview(''); const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u) }, [file])
  useEffect(() => { const form = input.current.form, reset = () => {setFile(); setErr('')}; form.addEventListener('reset', reset); return () => form.removeEventListener('reset', reset) }, [])
  const pick = e => {
    setHot(false); const f = e.target.files[0]
    const good = !f || accept.split(',').some(a => a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a)
    if (!good) e.target.value = ''
    setErr(good ? '' : 'Error: wrong file type. Choose ' + hint); setFile(good ? f : undefined)
  }
  return <div className="field"><span>{label}</span><div className={'drop' + (hot ? ' hot' : '')}>
    <input ref={input} type="file" aria-label={label} name={name} accept={accept} required={required} onChange={pick} onDragEnter={() => setHot(true)} onDragLeave={() => setHot(false)} onDrop={() => setHot(false)}/>
    {preview ? <img src={preview} alt="Preview"/> : <i>{file ? <Film/> : <UploadCloud/>}</i>}
    <b>{file ? file.name : hot ? 'Drop it now' : 'Drag and drop, or click'}</b>
    <small>{file ? (file.size / 1048576).toFixed(1) + ' MB' + (file.size > 50e6 ? '. Too big for free Supabase, may fail.' : '') : hint}</small>
    {file && <button type="button" aria-label="Remove file" onClick={() => {input.current.value = ''; setFile()}}><X/></button>}
  </div><Note m={err}/></div>
}
