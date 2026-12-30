import { useState } from 'react'
import type ChatSession from './api/ChatSession'
import LoginForm from './components/LoginForm/LoginForm'
import './App.css'
import MessageFeed from './components/MessageFeed/MessageFeed.tsx';

function App() {
  const [session, setSession] = useState<ChatSession | null>(null)

  return (
    <main className="app">
      <h1>GREEN-API Demo</h1>
      {session ? (
        <MessageFeed session={session} />
      ) : (
        <LoginForm onLogin={setSession} />
      )}
    </main>
  )
}

export default App
