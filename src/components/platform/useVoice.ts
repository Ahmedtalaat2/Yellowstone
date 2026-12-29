'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

const MAX_SECONDS = 60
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
  const [playing, setPlaying] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const keep = useRef(true)
  const audio = useRef<HTMLAudioElement | null>(null)
  const urls = useRef(new Map<string, string>())
  const wanted = useRef('')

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

  const quiet = useCallback(() => { wanted.current = ''; audio.current?.pause(); setPlaying('') }, [])
  /** Call from a tap, so the answer may be played later without another tap. */
  const unlock = useCallback(() => {
    if (!audio.current) audio.current = new Audio()
    audio.current.src = SILENCE
    audio.current.play().catch(() => {})
  }, [])

  const start = useCallback(async (onDone: (file: Blob, seconds: number) => void) => {
    quiet(); unlock()
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 })
    const parts: Blob[] = []
    const began = Date.now()
    keep.current = true
    const tick = setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000)
      setSeconds(s)
      if (s >= MAX_SECONDS && r.state === 'recording') r.stop()
    }, 250)
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
    r.onstop = () => {
      clearInterval(tick)
      stream.getTracks().forEach((t) => t.stop())
      setRecording(false); setSeconds(0)
      const len = (Date.now() - began) / 1000
      if (keep.current && len > 0.6) onDone(new Blob(parts, { type: r.mimeType || type || 'audio/webm' }), len)
    }
    rec.current = r
    r.start()
    setSeconds(0); setRecording(true)
  }, [quiet, unlock])

  const stop = useCallback((send: boolean) => {
    keep.current = send
    if (send) unlock()
    if (rec.current?.state === 'recording') rec.current.stop()
  }, [unlock])

  /** Reads an answer aloud (made once, then kept for this page). */
  const speak = useCallback(async (text: string, sig: string) => {
    quiet()
    wanted.current = sig; setPlaying(sig)
    try {
      let url = urls.current.get(sig)
      if (!url) {
        const r = await fetch('/api/consultations/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, sig }) })
        if (!r.ok) throw new Error()
        url = URL.createObjectURL(await r.blob())
        urls.current.set(sig, url)
      }
      if (wanted.current !== sig) return
      const a = audio.current || (audio.current = new Audio())
      a.onended = () => setPlaying((p) => (p === sig ? '' : p))
      a.src = url
      await a.play()
    } catch { if (wanted.current === sig) setPlaying('') }
  }, [quiet])

  return { ready, recording, seconds, playing, start, stop, speak, quiet }
}
