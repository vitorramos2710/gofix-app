import { useState } from 'react'
import CRM from './components/CRM'
import Chat from './components/Chat'

export default function App() {
  const [view, setView] = useState('crm')
  return view === 'crm'
    ? <CRM onViewChat={() => setView('chat')} />
    : <Chat onViewCRM={() => setView('crm')} />
}
