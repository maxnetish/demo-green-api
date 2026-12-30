import { useState } from 'react'
import type ChatSession from './api/ChatSession'
import LoginForm from './components/LoginForm/LoginForm'
import './App.css'

function App() {
  const [session, setSession] = useState<ChatSession | null>(null)

  return (
    <main className="app">
      <h1>GREEN-API Demo</h1>
      {session ? (
        <pre className="session">{JSON.stringify(session, null, 2)}</pre>
      ) : (
        <LoginForm onLogin={setSession} />
      )}
    </main>
  )
}

export default App
