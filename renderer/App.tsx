import { useEffect, useState } from 'react'
import { APP_CONFIG } from '@config/default'
import { Sidebar } from './layout/Sidebar'
import { MainHeader } from './layout/MainHeader'
import { ChatView } from './chat/ChatView'
import { UpdateReadySnackbar } from './components/UpdateReadySnackbar'

export function App() {
  const [activeNavId, setActiveNavId] = useState('agents-hub')

  useEffect(() => {
    const off = window.chatAPI?.onChatSelectNavRequest?.((navId) => {
      const id = String(navId ?? '').trim()
      if (id) setActiveNavId(id)
    })
    return () => off?.()
  }, [])

  return (
    <div className="app-layout">
      <header className="app-titlebar">
        <span className="app-titlebar-label">{APP_CONFIG.displayName}</span>
      </header>
      <div className="app-body">
        <Sidebar activeId={activeNavId} onSelect={setActiveNavId} />
        <main className="app-main">
          <MainHeader navId={activeNavId} />
          <div className="app-main-body">
            <ChatView navId={activeNavId} onNavId={setActiveNavId} />
          </div>
        </main>
      </div>
      <UpdateReadySnackbar />
    </div>
  )
}
