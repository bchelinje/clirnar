'use client'

import { Suspense, useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  getDoc,
  getDocs,
  or,
  and,
} from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Message {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  text: string
  createdAt: Date
  read: boolean
}

interface Conversation {
  id: string
  participantIds: string[]
  participantNames: string[]
  jobId: string
  jobType: string
  lastMessage?: string
  lastMessageAt?: Date
  unreadCount: number
}

function MessagesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { userData, loading: authLoading } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (!userData) return

    // Subscribe to conversations
    const conversationsQuery = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userData.id),
      orderBy('lastMessageAt', 'desc')
    )

    const unsubscribe = onSnapshot(conversationsQuery, (snapshot) => {
      const convos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        lastMessageAt: doc.data().lastMessageAt?.toDate(),
      })) as Conversation[]

      setConversations(convos)
      setLoading(false)

      // Auto-select conversation from URL
      const jobId = searchParams.get('jobId')
      if (jobId && convos.length > 0) {
        const convo = convos.find((c) => c.jobId === jobId)
        if (convo) {
          setSelectedConversation(convo.id)
        }
      }
    })

    return () => unsubscribe()
  }, [userData, authLoading, router, searchParams])

  useEffect(() => {
    if (!selectedConversation || !userData) return

    // Subscribe to messages
    const messagesQuery = query(
      collection(db, 'messages'),
      where('conversationId', '==', selectedConversation),
      orderBy('createdAt', 'asc')
    )

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const msgs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as Message[]

      setMessages(msgs)

      // Mark messages as read
      snapshot.docs.forEach(async (msgDoc) => {
        const msg = msgDoc.data()
        if (msg.senderId !== userData.id && !msg.read) {
          await updateDoc(doc(db, 'messages', msgDoc.id), {
            read: true,
          })
        }
      })

      // Scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    })

    return () => unsubscribe()
  }, [selectedConversation, userData])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newMessage.trim() || !selectedConversation || !userData) return

    try {
      await addDoc(collection(db, 'messages'), {
        conversationId: selectedConversation,
        senderId: userData.id,
        senderName: userData.fullName,
        text: newMessage.trim(),
        createdAt: new Date(),
        read: false,
      })

      // Update conversation last message
      await updateDoc(doc(db, 'conversations', selectedConversation), {
        lastMessage: newMessage.trim(),
        lastMessageAt: new Date(),
      })

      setNewMessage('')
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
    }
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const selectedConvo = conversations.find((c) => c.id === selectedConversation)

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : '/cleaner/dashboard'}
              className="text-2xl font-bold text-primary"
            >
              Clirnar
            </Link>
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : '/cleaner/dashboard'}
              className="text-gray-600 hover:text-gray-900"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
          <div className="flex h-full">
            {/* Conversations List */}
            <div className="w-1/3 border-r flex flex-col">
              <div className="p-4 border-b">
                <h2 className="text-xl font-bold">Messages</h2>
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <p className="text-4xl mb-2">💬</p>
                    <p>No conversations yet</p>
                  </div>
                ) : (
                  conversations.map((convo) => {
                    // Safely handle participantNames - ensure it's an array
                    const participantNames = Array.isArray(convo.participantNames)
                      ? convo.participantNames
                      : []
                    const otherParticipant = participantNames.find(
                      (name) => name !== userData?.fullName
                    ) || 'Unknown'
                    const unread = convo.unreadCount > 0

                    return (
                      <button
                        key={convo.id}
                        onClick={() => setSelectedConversation(convo.id)}
                        className={`w-full p-4 border-b text-left hover:bg-gray-50 transition ${
                          selectedConversation === convo.id ? 'bg-primary-50 border-l-4 border-l-primary' : ''
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-semibold">{otherParticipant}</span>
                          {unread && (
                            <span className="bg-primary text-white text-xs rounded-full px-2 py-1">
                              {convo.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 truncate">{convo.lastMessage || 'No messages yet'}</p>
                        <p className="text-xs text-gray-400 mt-1">{convo.jobType}</p>
                      </button>
                    )
                  })
                )}
              </div>
            </div>

            {/* Messages Area */}
            <div className="w-2/3 flex flex-col">
              {selectedConvo ? (
                <>
                  {/* Header */}
                  <div className="p-4 border-b">
                    <h3 className="font-semibold text-lg">
                      {selectedConvo.participantNames.find((name) => name !== userData?.fullName)}
                    </h3>
                    <p className="text-sm text-gray-600">{selectedConvo.jobType}</p>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((message, index) => {
                      const isOwn = message.senderId === userData?.id
                      const showTimestamp =
                        index === 0 || messages[index - 1].createdAt.getTime() - message.createdAt.getTime() > 300000

                      return (
                        <div key={message.id}>
                          {showTimestamp && (
                            <div className="text-center text-xs text-gray-500 my-2">
                              {message.createdAt.toLocaleTimeString('en-GB', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                          <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-xs px-4 py-2 rounded-lg ${
                                isOwn ? 'bg-primary text-white' : 'bg-gray-100 text-gray-900'
                              }`}
                            >
                              {!isOwn && <p className="text-xs font-semibold mb-1">{message.senderName}</p>}
                              <p className="text-sm">{message.text}</p>
                              {isOwn && message.read && <p className="text-xs mt-1 opacity-75">✓✓</p>}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input */}
                  <form onSubmit={handleSendMessage} className="p-4 border-t">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="submit"
                        disabled={!newMessage.trim()}
                        className="bg-primary text-white px-6 py-2 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
                      >
                        Send
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <p className="text-6xl mb-4">💬</p>
                    <p>Select a conversation to start messaging</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  )
}
