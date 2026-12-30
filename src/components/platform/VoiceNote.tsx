'use client'
import type { Voice } from '@/lib/voiceStore'

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

type Labels = { play: string; pause: string; seek: string; speed: string; note: string; sending: string; retry: string }
/** A voice message as in messaging apps: play, sound bars that fill while it plays, length. */
export function VoiceNote({ v, state, playing, active, pos, rate, t, onPlay, onPause, onSeek, onRate, onRetry }: {
  v: Voice; state?: 'sending' | 'failed'; playing: boolean; active: boolean; pos: number; rate: number; t: Labels
  onPlay: () => void; onPause: () => void; onSeek: (s: number) => void; onRate: () => void; onRetry: () => void
}) {
  const part = active && v.secs ? Math.min(1, pos / v.secs) : 0
  const failed = state === 'failed'
  return (
    <div className={`cw-vn${playing ? ' on' : ''}${state ? ` ${state}` : ''}`} role="group" aria-label={`${t.note} ${mmss(v.secs)}`} aria-busy={state === 'sending'}>
      <button type="button" className="cw-vn-play" onClick={failed ? onRetry : playing ? onPause : onPlay} aria-label={failed ? t.retry : playing ? t.pause : t.play}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          {failed ? <path d="M12 5a7 7 0 1 0 6.7 9h-2.1A5 5 0 1 1 12 7c1.4 0 2.6.6 3.5 1.5L13 11h6V5l-2.1 2.1A7 7 0 0 0 12 5Z" />
            : playing ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
              : <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7Z" />}
        </svg>
        {state === 'sending' && <span className="cw-vn-ring" />}
      </button>
      <div className="cw-vn-body">
        <div className="cw-vn-bars" aria-hidden="true">
          {v.peaks.map((p, i) => <i key={i} className={i / v.peaks.length < part ? 'past' : ''} style={{ height: `${Math.round(p * 100)}%` }} />)}
          <b style={{ left: `${part * 100}%` }} />
        </div>
        <input type="range" min={0} max={Math.max(0.1, v.secs)} step={0.1} value={active ? Math.min(pos, v.secs) : 0} aria-label={t.seek} aria-valuetext={mmss(active ? pos : 0)} disabled={!!state} onChange={(e) => onSeek(Number(e.target.value))} />
        <span className="cw-vn-time" role={state ? 'status' : undefined}>{failed ? t.retry : mmss(active ? pos : v.secs)}{state === 'sending' && <span className="sr-only">{t.sending}</span>}</span>
      </div>
      {active && !state && <button type="button" className="cw-vn-rate" onClick={onRate} aria-label={t.speed}>{rate}×</button>}
    </div>
  )
}
