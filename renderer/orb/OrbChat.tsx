/** 悬浮球工作台：经控制面 Agent 快捷提问 */
import { useCallback, useState } from 'react'
import { webSessionTrailBase } from '@config/default'

type ChatTurn = {
  role: 'user' | 'assistant'
  text: string
}

export function OrbChat() {
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = useCallback(async () => {
    const message = input.trim()
    if (!message || busy) return
    setBusy(true)
    setError('')
    setTurns((prev) => [...prev, { role: 'user', text: message }])
    setInput('')
    try {
      const res = await window.orbAPI?.agentChat?.({
        message,
        session_id: sessionId || undefined,
      })
      if (!res || !res.ok) {
        const msg = res && 'message' in res ? res.message : '提问失败'
        setError(msg || '提问失败')
        return
      }
      setSessionId(res.session_id)
      setTurns((prev) => [...prev, { role: 'assistant', text: res.reply }])
    } catch (e) {
      const err = e as Error
      setError(err?.message || String(e))
    } finally {
      setBusy(false)
    }
  }, [busy, input, sessionId])

  const openTrail = useCallback(() => {
    if (!sessionId || !webSessionTrailBase) return
    const base = webSessionTrailBase.replace(/\/$/, '')
    const url = `${base}?session_id=${encodeURIComponent(sessionId)}`
    void window.orbAPI?.openExternalUrl?.(url)
  }, [sessionId])

  return (
    <div className="orb-quick-ask app-scroll-area">
      <div className="orb-quick-ask-messages">
        {turns.length === 0 ? (
          <div className="orb-quick-ask-empty">
            <p>快捷提问</p>
            <p className="orb-quick-ask-hint">
              经控制面 /api/v1/agent/chat，与 Web 同一代理；例如「本部门有哪些人」
            </p>
          </div>
        ) : (
          turns.map((t, i) => (
            <div
              key={`${t.role}-${i}`}
              className={
                t.role === 'user' ? 'orb-quick-ask-bubble is-user' : 'orb-quick-ask-bubble is-ai'
              }
            >
              {t.text}
            </div>
          ))
        )}
      </div>

      {sessionId ? (
        <div className="orb-quick-ask-meta">
          <span>
            session_id：<code>{sessionId}</code>
          </span>
          {webSessionTrailBase ? (
            <button type="button" className="orb-quick-ask-link" onClick={openTrail}>
              在 Web 查看轨迹
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <div className="orb-quick-ask-error">{error}</div> : null}

      <div className="orb-quick-ask-compose">
        <textarea
          className="orb-quick-ask-textarea"
          rows={3}
          value={input}
          disabled={busy}
          placeholder="输入问题后发送…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send()
            }
          }}
        />
        <button
          type="button"
          className="orb-quick-ask-send"
          disabled={busy || !input.trim()}
          onClick={() => void send()}
        >
          {busy ? '发送中…' : '发送'}
        </button>
      </div>
    </div>
  )
}
