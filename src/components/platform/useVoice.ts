'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { readVoice, saveVoice } from '@/lib/voiceStore'

const MAX_SECONDS = 60
const LEVELS = 30
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

/**
 * Microphone and speaker for the chat. One <audio> element is reused: phones only let a page play sound
 * by itself through an element the client's own tap has already started.
 */
export function useVoice() {
  const [ready, setReady] = useState(false) // this browser can record
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [levels, setLevels] = useState<number[]>([]) // how loud the client is right now, newest last
  const [current, setCurrent] = useState('') // the message in the player
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0) // seconds played of the current message
  const [rate, setRate] = useState(1)
  const rec = useRef<MediaRecorder | null>(null)
  const keep = useRef(true)
  const audio = useRef<HTMLAudioElement | null>(null)
  const urls = useRef(new Map<string, string>())
  const wanted = useRef('')
  const speed = useRef(1)

  useEffect(() => {
    setReady(typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia)
    const kept = urls.current
    return () => {
      keep.current = false
      if (rec.current?.state === 'recording') rec.current.stop()
      audio.current?.pause()
      kept.forEach((u) => URL.revokeObjectURL(u))
      kept.clear()
    }
  }, [])

  const player = useCallback(() => {
    if (!audio.current) {
      const a = (audio.current = new Audio())
      a.onended = () => { if (wanted.current) { wanted.current = ''; setPlaying(false); setCurrent(''); setPos(0) } }
      a.ontimeupdate = () => { if (wanted.current) setPos(a.currentTime) }
      a.onpause = () => { if (!a.ended) setPlaying(false) }
      a.onplay = () => { if (wanted.current) setPlaying(true) }
    }
    return audio.current
  }, [])
  const quiet = useCallback(() => { wanted.current = ''; audio.current?.pause(); setPlaying(false); setCurrent(''); setPos(0) }, [])
  /** Call from a tap, so the answer may be played later without another tap. */
  const unlock = useCallback(() => {
    const a = player()
    a.src = SILENCE
    a.play().catch(() => {})
  }, [player])

  const start = useCallback(async (onDone: (file: Blob, seconds: number) => void) => {
    quiet(); unlock()
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 })
    const parts: Blob[] = []
    const began = Date.now()
    keep.current = true
    // the moving bars: only for the eye, the recording works without them
    let ctx: AudioContext | null = null
    let ear: AnalyserNode | null = null
    try { ctx = new AudioContext(); ear = ctx.createAnalyser(); ear.fftSize = 512; ctx.createMediaStreamSource(stream).connect(ear) } catch {}
    const wave = new Uint8Array(512)
    const tick = setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000)
      setSeconds(s)
      if (ear) {
        ear.getByteTimeDomainData(wave)
        const loud = Math.sqrt(wave.reduce((t, v) => t + ((v - 128) / 128) ** 2, 0) / wave.length)
        setLevels((l) => [...l, Math.min(1, 0.12 + loud * 4)].slice(-LEVELS))
      }
      if (s >= MAX_SECONDS && r.state === 'recording') r.stop()
    }, 110)
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
    r.onstop = () => {
      clearInterval(tick)
      ctx?.close().catch(() => {})
      stream.getTracks().forEach((t) => t.stop())
      setRecording(false); setSeconds(0); setLevels([])
      const len = (Date.now() - began) / 1000
      if (keep.current && len > 0.6) onDone(new Blob(parts, { type: r.mimeType || type || 'audio/webm' }), len)
    }
    rec.current = r
    r.start()
    setSeconds(0); setLevels([]); setRecording(true)
  }, [quiet, unlock])

  const stop = useCallback((send: boolean) => {
    keep.current = send
    if (send) unlock()
    if (rec.current?.state === 'recording') rec.current.stop()
  }, [unlock])

  const hold = useCallback((id: string, b: Blob) => { if (!urls.current.has(id)) urls.current.set(id, URL.createObjectURL(b)) }, [])
  /** Keeps a recording for playing again, now and after a reload. */
  const add = useCallback((id: string, b: Blob) => { hold(id, b); void saveVoice(id, b) }, [hold])
  /** An answer read by the voice; null when the voice is not available. */
  const fetchAnswer = useCallback(async (text: string, sig: string): Promise<Blob | null> => {
    try {
      const r = await fetch('/api/consultations/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, sig }), signal: AbortSignal.timeout(20e3) })
      if (!r.ok) return null
      const b = await r.blob()
      add(sig, b)
      return b
    } catch { return null }
  }, [add])
  /** Plays a message, or goes on where it was paused. False when its sound is gone from this browser. */
  const play = useCallback(async (id: string, at?: number): Promise<boolean> => {
    const a = player()
    if (wanted.current !== id) {
      a.pause()
      wanted.current = id; setCurrent(id); setPos(at || 0)
      if (!urls.current.has(id)) { const b = await readVoice(id); if (b) hold(id, b) }
      const url = urls.current.get(id)
      if (wanted.current !== id) return true
      if (!url) { quiet(); return false }
      a.src = url
    }
    if (at !== undefined) a.currentTime = at
    a.playbackRate = speed.current
    try { await a.play() } catch { setPlaying(false) }
    return true
  }, [player, hold, quiet])
  const pause = useCallback(() => audio.current?.pause(), [])
  const faster = useCallback(() => { speed.current = speed.current === 1 ? 1.5 : speed.current === 1.5 ? 2 : 1; setRate(speed.current); if (audio.current) audio.current.playbackRate = speed.current }, [])
  const isBusy = useCallback(() => !!wanted.current && !audio.current?.paused, [])

  return { unlock, ready, recording, seconds, levels, current, playing, pos, rate, start, stop, add, fetchAnswer, play, pause, quiet, faster, isBusy }
}
