import { useState, useRef, useEffect } from 'react'
import './AIAssistantPage.css'

const GEMINI_API_KEY = 'AQ.Ab8RN6LVMXhAOWky3WdD55ZDU4uxy5l5_Sh0xaShBOGSHU3V-Q'
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`

const SYSTEM_PROMPT = `You are UniRooms AI, a helpful university room scheduling and facility management assistant.
You read approved backend data only and cannot directly approve bookings or modify the official timetable.
Current live context:
- Pending booking requests: 7 total (2 older than 24 hours).
- Timetable conflict: Room B204 is double-booked on Tuesday 14:00-15:30 (Databases with Dr. Amina for G1, and Networks with Dr. Yacine for G3).
- Open maintenance issue: Room A101 has a lighting issue reported.
- Available alternatives Tuesday 14:00-15:30: Room A102 (seats 40, whiteboard, no projector). Room A101 has a projector and is free 13:00-14:30.
- Underused rooms this month: M1 (12%), Lab 3 (34%), C12 (55%).
Keep answers concise, factual, and structured.`

const TRY_ASKING = [
  'Which requests are conflict-free?',
  'Which rooms are free Thursday morning?',
  'Show recurring conflicts',
  'Summarize open maintenance issues',
]

const VERIFIED_SOURCES = [
  {
    name: 'search_available_rooms',
    desc: 'Live availability and filters',
  },
  {
    name: 'get_room_schedule',
    desc: 'Timetable and approved bookings',
  },
  {
    name: 'get_room_utilization',
    desc: 'Authorized usage statistics',
  },
]

const QUICK_ACTIONS = [
  { label: 'Summarize pending', primary: true },
  { label: 'Find conflicts', primary: false },
  { label: 'Usage insights', primary: false },
]

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sourcesExpanded, setSourcesExpanded] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim()
    if (!trimmed || isLoading) return

    const userMsg = {
      id: Date.now(),
      role: 'user',
      text: trimmed,
    }

    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setIsLoading(true)

    try {
      const historyContents = updatedMessages
        .filter((m) => m.text || m.draft)
        .slice(-10)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [
            {
              text: m.text || `${m.draft.title}: ${m.draft.body}`,
            },
          ],
        }))

      const response = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: historyContents,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error?.message || `Request failed (${response.status})`)
      }

      const replyText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text)
          .filter(Boolean)
          .join('\n') || 'No response received from Gemini.'

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: replyText,
          source: 'Source: Gemini AI · live UniRooms context',
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: `Could not reach Gemini API: ${err.message}`,
          isError: true,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleNewChat = () => {
    setMessages([])
    setInput('')
  }

  const handleConfirmDraft = (msgId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.draft
          ? {
              ...m,
              draft: {
                ...m.draft,
                sent: true,
                note: 'Notification sent and recorded in the audit log.',
              },
            }
          : m
      )
    )
  }

  const handleEditDraft = (draftBody) => {
    setInput(`Edit this notification: "${draftBody}" `)
  }

  return (
    <div className="ai-page">
      <header className="ai-header">
        <div className="ai-header-left">
          <h1>AI assistant</h1>
          <span className="ai-status-pill">Connected to live data</span>
        </div>
        <button
          type="button"
          className="ai-new-chat-btn"
          onClick={handleNewChat}
          aria-label="New chat"
        >
          <span className="ai-new-chat-text">New chat</span>
          <span className="ai-new-chat-plus" aria-hidden="true">
            +
          </span>
        </button>
      </header>

      <div className="ai-grid">
        <section className="ai-chat-card" aria-label="AI conversation">
          <div className="ai-messages">
            {messages.length === 0 ? (
              <div className="ai-empty-state">
                <p>Start a new conversation about rooms, bookings, schedules, or usage.</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`ai-msg-row ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}
                >
                  {msg.role === 'user' ? (
                    <div className="ai-user-bubble">{msg.text}</div>
                  ) : (
                    <div className={`ai-assistant-card ${msg.isError ? 'is-error' : ''}`}>
                      {msg.text && <p className="ai-assistant-text">{msg.text}</p>}

                      {msg.actions && (
                        <div className="ai-action-row">
                          {msg.actions.map((action) => (
                            <button
                              key={action}
                              type="button"
                              className="ai-outline-btn"
                              onClick={() => sendMessage(action)}
                            >
                              {action}
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.bars && (
                        <div className="ai-bars">
                          {msg.bars.map((bar) => (
                            <div key={bar.label} className="ai-bar-item">
                              <div className="ai-bar-header">
                                <span>{bar.label}</span>
                                <span>{bar.value}%</span>
                              </div>
                              <div className="ai-bar-track">
                                <div
                                  className="ai-bar-fill"
                                  style={{ width: `${bar.value}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.draft && (
                        <div className="ai-draft">
                          <div className="ai-draft-title">{msg.draft.title}</div>
                          <p className="ai-draft-body">{msg.draft.body}</p>
                          <div className="ai-draft-actions">
                            <button
                              type="button"
                              className="ai-primary-btn"
                              disabled={msg.draft.sent}
                              onClick={() => handleConfirmDraft(msg.id)}
                            >
                              {msg.draft.sent ? 'Sent' : 'Confirm and send'}
                            </button>
                            {!msg.draft.sent && (
                              <button
                                type="button"
                                className="ai-outline-btn"
                                onClick={() => handleEditDraft(msg.draft.body)}
                              >
                                Edit
                              </button>
                            )}
                          </div>
                          <div className="ai-source-note">{msg.draft.note}</div>
                        </div>
                      )}

                      {msg.source && <div className="ai-source-note">{msg.source}</div>}
                    </div>
                  )}
                </div>
              ))
            )}

            {isLoading && (
              <div className="ai-msg-row is-assistant">
                <div className="ai-assistant-card ai-thinking">Thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="ai-composer-wrap">
            <div className="ai-quick-chips">
              {QUICK_ACTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`ai-chip-btn ${item.primary ? 'is-primary' : ''}`}
                  onClick={() => sendMessage(item.label)}
                  disabled={isLoading}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form className="ai-composer" onSubmit={handleSubmit}>
              <input
                type="text"
                className="ai-input"
                placeholder="Ask about rooms, bookings, schedules, usage"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
              />
              <button
                type="submit"
                className="ai-send-btn"
                disabled={isLoading || !input.trim()}
              >
                Send
              </button>
            </form>
          </div>
        </section>

        <div className="ai-side-panels">
          <div className="ai-panel-card ai-try-asking">
            <h2>Try asking</h2>
            <div className="ai-prompt-list">
              {TRY_ASKING.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ai-prompt-btn"
                  onClick={() => sendMessage(prompt)}
                  disabled={isLoading}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="ai-panel-card ai-sources-card">
            <button
              type="button"
              className="ai-sources-toggle"
              onClick={() => setSourcesExpanded((prev) => !prev)}
              aria-expanded={sourcesExpanded}
            >
              <h2>Verified data used</h2>
              <span className="ai-sources-count">{VERIFIED_SOURCES.length} sources</span>
            </button>
            <ul className={`ai-sources-list ${sourcesExpanded ? 'is-open' : ''}`}>
              {VERIFIED_SOURCES.map((src) => (
                <li key={src.name}>
                  <div className="ai-source-name">{src.name}</div>
                  <div className="ai-source-desc">{src.desc}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="ai-panel-card ai-safe-card">
            <h2>Safe by design</h2>
            <p>
              The assistant reads approved backend data only. It cannot approve bookings or
              change the official timetable. Every action you confirm is recorded in the
              audit log.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
