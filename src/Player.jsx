import React, {useEffect, useRef, useState} from 'react'
import {Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX, Maximize} from 'lucide-react'
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
export default function Player({src, poster}) {
  const box = useRef(), vid = useRef(), timer = useRef()
  const [on, setOn] = useState(false), [t, setT] = useState(0), [dur, setDur] = useState(0), [mute, setMute] = useState(false), [rate, setRate] = useState(1), [idle, setIdle] = useState(false), [note, setNote] = useState('')
  const wake = () => { setIdle(false); clearTimeout(timer.current); timer.current = setTimeout(() => setIdle(true), 2500) }
  useEffect(() => () => clearTimeout(timer.current), [])
  const toggle = () => { wake(); vid.current.paused ? vid.current.play() : vid.current.pause() }
  const skip = s => { wake(); vid.current.currentTime += s }
  const sound = () => { vid.current.muted = !vid.current.muted }
  const speed = () => { const r = {1: 1.25, 1.25: 1.5, 1.5: 2, 2: 1}[rate]; vid.current.playbackRate = r; setRate(r) }
  const full = () => document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen ? box.current.requestFullscreen() : vid.current.webkitEnterFullscreen()
  const keys = e => {
    if (e.target.tagName === 'INPUT' || (e.key === ' ' && e.target.tagName === 'BUTTON')) return
    const act = {' ': toggle, k: toggle, f: full, m: sound, ArrowLeft: () => skip(-10), ArrowRight: () => skip(10)}[e.key]
    if (act) { e.preventDefault(); act() }
  }
  return <div ref={box} tabIndex="0" className={'player' + (idle && on ? ' hide' : '')} onKeyDown={keys} onPointerMove={e => e.pointerType === 'mouse' && wake()}>
    <video ref={vid} className="screen" src={src} poster={poster} playsInline onClick={() => idle && on ? wake() : toggle()}
      onPlay={() => {setOn(true); wake()}} onPause={() => setOn(false)} onTimeUpdate={e => setT(e.target.currentTime)} onDurationChange={e => setDur(e.target.duration)}
      onVolumeChange={e => setMute(e.target.muted)} onWaiting={() => setNote('Buffering, hold on')} onPlaying={() => setNote('')} onError={() => setNote('Cannot play this file. Upload MP4 (H.264).')}/>
    {note && <p className="note" role="status">{note}</p>}
    <button className="mid" onClick={toggle} aria-label={on ? 'Pause' : 'Play'}>{on ? <Pause/> : <Play/>}</button>
    <div className="ui">
      <span className="time">{fmt(t)} / {fmt(dur || 0)}</span>
      <input className="seek" type="range" aria-label="Seek" min="0" max={dur || 0} step="0.1" value={t} style={{'--p': (dur ? t / dur * 100 : 0) + '%'}} onChange={e => {wake(); vid.current.currentTime = e.target.value}}/>
      <div className="ctrl">
        <button onClick={toggle} aria-label={on ? 'Pause' : 'Play'}>{on ? <Pause/> : <Play/>}</button>
        <button onClick={() => skip(-10)} aria-label="Back 10 seconds"><RotateCcw/></button>
        <button onClick={() => skip(10)} aria-label="Forward 10 seconds"><RotateCw/></button>
        <button onClick={speed} aria-label="Playback speed">{rate}x</button>
        <button onClick={sound} aria-label={mute ? 'Unmute' : 'Mute'}>{mute ? <VolumeX/> : <Volume2/>}</button>
        <button onClick={full} aria-label="Full screen"><Maximize/></button>
      </div></div></div>
}
