import { useState, useRef, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const s = {
  input: { background: '#111', border: '1px solid #333', borderRadius: 6, padding: '8px 12px', color: '#f0f0f0', fontSize: 13, width: '100%' },
  btn: (primary) => ({ background: primary ? '#f0f0f0' : 'transparent', color: primary ? '#0f0f0f' : '#888', border: primary ? 'none' : '1px solid #333', borderRadius: 6, padding: '8px 16px', fontSize: 13, fontWeight: 500, cursor: 'pointer' }),
}

const extractInfo = (text) => {
  const lower = text.toLowerCase()
  const info = {}
  const yearMatch = text.match(/\b(19|20)\d{2}\b/)
  if (yearMatch) info.year = yearMatch[0]
  const models = ['prius', 'lexus', 'rx400', 'rx450', 'gs450', 'highlander', 'camry']
  const foundModel = models.find(m => lower.includes(m))
  if (foundModel) info.model = foundModel.charAt(0).toUpperCase() + foundModel.slice(1)
  const phoneMatch = text.match(/(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/)
  if (phoneMatch) info.phone = phoneMatch[0]
  const symptoms = ['triangle', 'warning', "won't start", 'dead', 'reduced power', 'hybrid battery', 'p0a80', 'p3000', 'check hybrid']
  const foundSym = symptoms.find(sym => lower.includes(sym))
  if (foundSym) info.symptom = text.slice(0, 120)
  const cities = ['los angeles', 'orange county', 'san diego', 'riverside', 'pasadena', 'torrance', 'long beach', 'irvine', 'anaheim', 'glendale', 'burbank', 'compton', 'inglewood', 'gardena', 'garden grove', 'santa ana', 'fullerton']
  const foundCity = cities.find(c => lower.includes(c))
  if (foundCity) info.location = foundCity.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  const nameMatch = text.match(/(?:i['']?m|i am|my name is|this is|it['']s)\s+([A-Z][a-z]+)/i)
  if (nameMatch) info.name = nameMatch[1]
  return info
}

export default function Chat({ onViewCRM }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hey! Thanks for reaching out to GoFix Today 👋 What vehicle are you having trouble with?" }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [leadId, setLeadId] = useState(null)
  const [leadData, setLeadData] = useState({ name: '', phone: '', model: 'Prius', year: '', symptom: '', location: '' })
  const [saved, setSaved] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  const updateLead = async (newData) => {
    const merged = { ...leadData, ...newData }
    setLeadData(merged)
    if (leadId) {
      await supabase.from('leads').update({
        name: merged.name || null,
        phone: merged.phone || null,
        model: merged.model || 'Prius',
        year: merged.year || null,
        symptom: merged.symptom || null,
        notes: merged.location ? `Location: ${merged.location}` : null,
        chat_history: messages,
        source: 'Chat',
        status: 'Lead',
      }).eq('id', leadId)
    } else {
      const { data } = await supabase.from('leads').insert({
        date: new Date().toISOString().split('T')[0],
        name: merged.name || 'Chat Lead',
        phone: merged.phone || null,
        model: merged.model || 'Prius',
        year: merged.year || null,
        symptom: merged.symptom || null,
        notes: merged.location ? `Location: ${merged.location}` : null,
        chat_history: messages,
        source: 'Chat',
        status: 'Lead',
        service: 'Diagnostic $99',
      }).select()
      if (data?.[0]) setLeadId(data[0].id)
    }
  }

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    const extracted = extractInfo(input)
    if (Object.keys(extracted).length > 0) await updateLead(extracted)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages.map(m => ({ role: m.role, content: m.content })) })
      })
      const data = await res.json()
      const reply = data.content?.find(c => c.type === 'text')?.text || "Let me get a technician to reach out. What's your best number?"
      const assistantMsg = { role: 'assistant', content: reply }
      setMessages(prev => [...prev, assistantMsg])
      const extractedFromReply = extractInfo(reply)
      if (Object.keys(extractedFromReply).length > 0) await updateLead(extractedFromReply)
      await supabase.from('leads').update({ chat_history: [...newMessages, assistantMsg] }).eq('id', leadId)
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "One sec — what's the best number to reach you? I'll have someone call you right back." }])
    }
    setLoading(false)
  }

  const completedFields = Object.values(leadData).filter(Boolean).length
  const total = Object.keys(leadData).length

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 2 }}>Chat IA — GoFix Today</h1>
          <p style={{ fontSize: 12, color: '#555' }}>Leads capturados automaticamente no CRM</p>
        </div>
        <button onClick={onViewCRM} style={s.btn(false)}>← CRM</button>
      </div>

      <div style={{ background: '#1a1a1a', border: '1px solid #222', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 11, color: '#555', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Lead capturado — {Math.round((completedFields / total) * 100)}% qualificado</p>
          <div style={{ height: 3, background: '#111', borderRadius: 2, marginBottom: 8 }}>
            <div style={{ width: Math.round((completedFields / total) * 100) + '%', height: '100%', background: '#0F6E56', borderRadius: 2, transition: 'width 0.3s' }} />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {Object.entries(leadData).map(([k, v]) => (
              <span key={k} style={{ fontSize: 11, color: v ? '#aaa' : '#333' }}>
                <span style={{ color: '#555', textTransform: 'capitalize' }}>{k}: </span>{v || '—'}
              </span>
            ))}
          </div>
        </div>
        {leadId && !saved && (
          <button onClick={() => { setSaved(true); onViewCRM() }} style={{ ...s.btn(true), fontSize: 12, padding: '6px 12px', alignSelf: 'flex-start', flexShrink: 0 }}>
            Ver no CRM →
          </button>
        )}
      </div>

      <div style={{ background: '#1a1a1a', border: '1px solid #222', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ background: '#161616', padding: '10px 14px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0F6E56' }} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>GoFix Today</span>
          <span style={{ fontSize: 11, color: '#555' }}>· Mobile Hybrid Battery SoCal</span>
        </div>

        <div style={{ height: 400, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '78%',
                padding: '9px 13px',
                borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: m.role === 'user' ? '#f0f0f0' : '#222',
                color: m.role === 'user' ? '#0f0f0f' : '#e0e0e0',
                fontSize: 13,
                lineHeight: 1.55,
              }}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex' }}>
              <div style={{ background: '#222', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', display: 'flex', gap: 4 }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#555', display: 'inline-block', animation: `pulse 1s ${i * 0.2}s infinite` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{ borderTop: '1px solid #222', padding: '10px 12px', display: 'flex', gap: 8 }}>
          <input value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Simule um cliente chegando via SMS..."
            style={{ ...s.input, flex: 1 }} />
          <button onClick={send} disabled={loading || !input.trim()} style={{ ...s.btn(true), opacity: loading || !input.trim() ? 0.4 : 1 }}>
            Enviar
          </button>
        </div>
      </div>

      <div style={{ marginTop: '1rem', background: '#1a1a1a', borderRadius: 10, padding: '0.85rem 1rem', border: '1px solid #222' }}>
        <p style={{ fontSize: 12, fontWeight: 500, marginBottom: 6, color: '#888' }}>Integrar com SMS real</p>
        <p style={{ fontSize: 12, color: '#555', lineHeight: 1.6 }}>
          Configure <strong style={{ color: '#aaa' }}>OpenPhone</strong> (~$10/mês) com webhook apontando para <code style={{ background: '#111', padding: '1px 5px', borderRadius: 4, fontSize: 11 }}>https://seu-app.vercel.app/api/chat</code> — quando cliente mandar SMS, a IA responde automaticamente e o lead cai no CRM.
        </p>
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:0.3} 50%{opacity:1} }`}</style>
    </div>
  )
}
