import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const STATUSES = ['Lead', 'Quoted', 'Closed', 'Job Done', 'Rework', 'Lost']
const SOURCES = ['Google Ads', 'Yelp', 'Nextdoor', 'Referral', 'Marketplace', 'Instagram', 'Organic', 'Chat', 'Other']
const SERVICES = ['Diagnostic $99', 'Battery Repair', 'Full Replacement', 'Cells Sale', 'Other']

const STATUS_COLOR = {
  Lead: '#378ADD', Quoted: '#BA7517', Closed: '#3B6D11',
  'Job Done': '#0F6E56', Rework: '#A32D2D', Lost: '#555'
}

const empty = {
  date: new Date().toISOString().split('T')[0],
  name: '', phone: '', model: 'Prius', year: '',
  symptom: '', source: 'Google Ads', service: 'Diagnostic $99',
  quote_value: '', final_value: '', status: 'Lead',
  mechanic: '', rework: false, review: false, notes: ''
}

const s = {
  card: { background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10, padding: '1rem 1.1rem' },
  input: { background: '#111', border: '1px solid #333', borderRadius: 6, padding: '7px 10px', color: '#f0f0f0', fontSize: 13, width: '100%' },
  btn: (primary) => ({ background: primary ? '#f0f0f0' : 'transparent', color: primary ? '#0f0f0f' : '#888', border: primary ? 'none' : '1px solid #333', borderRadius: 6, padding: '7px 16px', fontSize: 13, fontWeight: 500, cursor: 'pointer' }),
  label: { fontSize: 11, color: '#666', display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' },
  badge: (status) => ({ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: STATUS_COLOR[status] + '22', color: STATUS_COLOR[status], fontWeight: 500 })
}

export default function CRM({ onViewChat }) {
  const [leads, setLeads] = useState([])
  const [view, setView] = useState('dashboard')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState('All')

  useEffect(() => { fetchLeads() }, [])

  const fetchLeads = async () => {
    setLoading(true)
    const { data } = await supabase.from('leads').select('*').order('created_at', { ascending: false })
    if (data) setLeads(data)
    setLoading(false)
  }

  const saveLead = async () => {
    if (!form.name) return
    setSaving(true)
    const payload = {
      ...form,
      quote_value: parseFloat(form.quote_value) || null,
      final_value: parseFloat(form.final_value) || null,
    }
    if (editId) {
      await supabase.from('leads').update(payload).eq('id', editId)
    } else {
      await supabase.from('leads').insert(payload)
    }
    await fetchLeads()
    setShowForm(false)
    setEditId(null)
    setForm(empty)
    setSaving(false)
  }

  const updateStatus = async (id, status) => {
    await supabase.from('leads').update({ status }).eq('id', id)
    setLeads(prev => prev.map(l => l.id === id ? { ...l, status } : l))
  }

  const deleteLead = async (id) => {
    if (!confirm('Deletar este lead?')) return
    await supabase.from('leads').delete().eq('id', id)
    setLeads(prev => prev.filter(l => l.id !== id))
  }

  const openEdit = (lead) => {
    setForm({ ...lead, quote_value: lead.quote_value || '', final_value: lead.final_value || '' })
    setEditId(lead.id)
    setShowForm(true)
    setView('leads')
  }

  const filtered = filter === 'All' ? leads : leads.filter(l => l.status === filter)

  const metrics = {
    total: leads.length,
    closed: leads.filter(l => ['Closed', 'Job Done'].includes(l.status)).length,
    done: leads.filter(l => l.status === 'Job Done').length,
    revenue: leads.filter(l => l.final_value).reduce((s, l) => s + (l.final_value || 0), 0),
    reworks: leads.filter(l => l.rework).length,
    reviews: leads.filter(l => l.review).length,
    closeRate: leads.length > 0 ? Math.round((leads.filter(l => ['Closed', 'Job Done'].includes(l.status)).length / leads.length) * 100) : 0,
    avgTicket: leads.filter(l => l.final_value).length > 0
      ? Math.round(leads.filter(l => l.final_value).reduce((s, l) => s + (l.final_value || 0), 0) / leads.filter(l => l.final_value).length) : 0
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 2 }}>GoFix Today</h1>
          <p style={{ fontSize: 13, color: '#666' }}>{leads.length} leads · Hybrid Battery CRM</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onViewChat} style={s.btn(false)}>Chat IA →</button>
          <button onClick={() => { setForm(empty); setEditId(null); setShowForm(true); setView('leads') }} style={s.btn(true)}>+ Lead</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: '1.5rem', borderBottom: '1px solid #1e1e1e', paddingBottom: 12 }}>
        {['dashboard', 'leads', 'pipeline'].map(v => (
          <button key={v} onClick={() => setView(v)} style={{ ...s.btn(view === v), textTransform: 'capitalize', padding: '6px 14px' }}>{v}</button>
        ))}
      </div>

      {showForm && (
        <div style={{ ...s.card, marginBottom: '1.5rem' }}>
          <p style={{ fontSize: 14, fontWeight: 500, marginBottom: '1rem' }}>{editId ? 'Editar lead' : 'Novo lead'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 10 }}>
            {[['Data', 'date', 'date'], ['Nome', 'name', 'text'], ['Telefone', 'phone', 'text'], ['Modelo', 'model', 'text'], ['Ano', 'year', 'text'], ['Sintoma', 'symptom', 'text']].map(([l, k, t]) => (
              <div key={k}><label style={s.label}>{l}</label><input type={t} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} style={s.input} /></div>
            ))}
            {[['Fonte', 'source', SOURCES], ['Serviço', 'service', SERVICES], ['Status', 'status', STATUSES]].map(([l, k, opts]) => (
              <div key={k}><label style={s.label}>{l}</label><select value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} style={s.input}>{opts.map(o => <option key={o}>{o}</option>)}</select></div>
            ))}
            {[['Quote ($)', 'quote_value'], ['Final ($)', 'final_value'], ['Mecânico', 'mechanic']].map(([l, k]) => (
              <div key={k}><label style={s.label}>{l}</label><input value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} style={s.input} /></div>
            ))}
          </div>
          <div style={{ marginBottom: 10 }}>
            <label style={s.label}>Observações</label>
            <textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} style={{ ...s.input, resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
            {[['rework', 'Rework'], ['review', 'Review coletado']].map(([k, l]) => (
              <label key={k} style={{ fontSize: 13, color: '#888', display: 'flex', gap: 6, cursor: 'pointer', alignItems: 'center' }}>
                <input type="checkbox" checked={form[k] || false} onChange={e => setForm({ ...form, [k]: e.target.checked })} />{l}
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={saveLead} disabled={saving} style={s.btn(true)}>{saving ? 'Salvando...' : 'Salvar'}</button>
            <button onClick={() => { setShowForm(false); setEditId(null) }} style={s.btn(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8, marginBottom: '1.5rem' }}>
            {[['Leads', metrics.total], ['Fechados', metrics.closed], ['Concluídos', metrics.done], ['Close rate', metrics.closeRate + '%'], ['Receita', '$' + metrics.revenue.toLocaleString()], ['Ticket médio', '$' + metrics.avgTicket], ['Reworks', metrics.reworks], ['Reviews', metrics.reviews]].map(([l, v]) => (
              <div key={l} style={{ background: '#1a1a1a', border: '1px solid #222', borderRadius: 8, padding: '0.75rem' }}>
                <p style={{ fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{l}</p>
                <p style={{ fontSize: 22, fontWeight: 600 }}>{loading ? '—' : v}</p>
              </div>
            ))}
          </div>

          <div style={{ ...s.card }}>
            <p style={{ fontSize: 13, fontWeight: 500, marginBottom: '1rem' }}>Leads recentes</p>
            {leads.length === 0 && !loading && <p style={{ fontSize: 13, color: '#555', textAlign: 'center', padding: '2rem' }}>Nenhum lead ainda. Adicione o primeiro ou use o Chat IA.</p>}
            {leads.slice(0, 8).map(l => (
              <div key={l.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #1e1e1e' }}>
                <div>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{l.name || '—'}</span>
                  <span style={{ fontSize: 12, color: '#555', marginLeft: 8 }}>{l.model} {l.year} · {l.service}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {l.final_value && <span style={{ fontSize: 12, color: '#0F6E56', fontWeight: 500 }}>${l.final_value}</span>}
                  <span style={s.badge(l.status)}>{l.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'leads' && (
        <div>
          <div style={{ display: 'flex', gap: 6, marginBottom: '1rem', flexWrap: 'wrap' }}>
            {['All', ...STATUSES].map(st => (
              <button key={st} onClick={() => setFilter(st)} style={{ ...s.btn(filter === st), fontSize: 12, padding: '4px 10px' }}>
                {st} ({st === 'All' ? leads.length : leads.filter(l => l.status === st).length})
              </button>
            ))}
          </div>
          {loading && <p style={{ color: '#555', fontSize: 13 }}>Carregando...</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map(l => (
              <div key={l.id} style={s.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{l.name}</span>
                      <span style={{ fontSize: 12, color: '#555' }}>{l.phone}</span>
                      <span style={s.badge(l.status)}>{l.status}</span>
                      {l.rework && <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 20, background: '#A32D2D22', color: '#A32D2D' }}>Rework</span>}
                      {l.review && <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 20, background: '#0F6E5622', color: '#0F6E56' }}>Review ✓</span>}
                    </div>
                    <p style={{ fontSize: 12, color: '#555', margin: '2px 0' }}>{l.date} · {l.model} {l.year} · {l.service} · {l.source}</p>
                    {l.symptom && <p style={{ fontSize: 12, color: '#444', margin: '2px 0', fontStyle: 'italic' }}>"{l.symptom}"</p>}
                    <p style={{ fontSize: 12, color: '#555', margin: '2px 0' }}>
                      {l.quote_value ? `Quote: $${l.quote_value}` : ''}{l.final_value ? ` · Fechado: $${l.final_value}` : ''}{l.mechanic ? ` · Mec: ${l.mechanic}` : ''}
                    </p>
                    {l.notes && <p style={{ fontSize: 12, color: '#444', margin: '4px 0 0', fontStyle: 'italic' }}>{l.notes}</p>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                    <select value={l.status} onChange={e => updateStatus(l.id, e.target.value)}
                      style={{ ...s.input, width: 'auto', fontSize: 11, padding: '4px 6px' }}>
                      {STATUSES.map(st => <option key={st}>{st}</option>)}
                    </select>
                    <button onClick={() => openEdit(l)} style={{ ...s.btn(false), padding: '4px 10px', fontSize: 11 }}>Edit</button>
                    <button onClick={() => deleteLead(l.id)} style={{ ...s.btn(false), padding: '4px 10px', fontSize: 11, color: '#A32D2D' }}>Del</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'pipeline' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 10 }}>
          {STATUSES.map(st => {
            const col = leads.filter(l => l.status === st)
            return (
              <div key={st} style={{ background: '#1a1a1a', borderRadius: 10, padding: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: STATUS_COLOR[st] }}>{st}</span>
                  <span style={{ ...s.badge(st) }}>{col.length}</span>
                </div>
                {col.map(l => (
                  <div key={l.id} onClick={() => openEdit(l)}
                    style={{ background: '#111', border: '1px solid #222', borderRadius: 7, padding: 8, marginBottom: 6, cursor: 'pointer' }}>
                    <p style={{ fontSize: 12, fontWeight: 500, marginBottom: 2 }}>{l.name}</p>
                    <p style={{ fontSize: 11, color: '#555' }}>{l.model} {l.year}</p>
                    {l.final_value && <p style={{ fontSize: 11, color: '#0F6E56', marginTop: 2 }}>${l.final_value}</p>}
                  </div>
                ))}
                {col.length === 0 && <p style={{ fontSize: 11, color: '#333', textAlign: 'center', marginTop: 8 }}>Vazio</p>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
