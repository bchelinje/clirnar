'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  onSnapshot,
  orderBy,
  updateDoc,
  doc,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Message {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  receiverId: string
  receiverName: string
  content: string
  timestamp: Date
  read: boolean
  type: 'text' | 'system' | 'image'
  imageUrl?: string
}

interface Conversation {
  id: string
  participantIds: string[]
  participantNames: Record<string, string>
  participantPhotos: Record<string, string>
  jobId?: string
  jobType?: string
  lastMessage: string
  lastMessageAt: Date
  unreadCount: Record<string, number>
}

export default function MessagesPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData) {
      fetchConversations()
    }
  }, [userData, authLoading, router])

  useEffect(() => {
    if (selectedConversation && userData) {
      // Subscribe to messages in real-time
      const messagesQuery = query(
        collection(db, 'messages'),
        where('conversationId', '==', selectedConversation.id),
        orderBy('timestamp', 'asc')
      )

      const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
        const messagesList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate() || new Date(),
        })) as Message[]

        setMessages(messagesList)

        // Mark messages as read
        snapshot.docs.forEach(async (messageDoc) => {
          const message = messageDoc.data()
          if (message.receiverId === userData.id && !message.read) {
            await updateDoc(doc(db, 'messages', messageDoc.id), {
              read: true,
            })
          }
        })

        // Reset unread count for this conversation
        updateDoc(doc(db, 'conversations', selectedConversation.id), {
          [`unreadCount.${userData.id}`]: 0,
        })

        // Scroll to bottom
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      })

      return () => unsubscribe()
    }
  }, [selectedConversation, userData])

  const fetchConversations = async () => {
    if (!userData) return

    try {
      // Fetch conversations where user is a participant
      const conversationsQuery = query(
        collection(db, 'conversations'),
        where('participantIds', 'array-contains', userData.id)
      )

      const unsubscribe = onSnapshot(conversationsQuery, (snapshot) => {
        const conversationsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          lastMessageAt: doc.data().lastMessageAt?.toDate() || new Date(),
        })) as Conversation[]

        // Sort by last message time
        const sortedConversations = conversationsList.sort(
          (a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime()
        )

        setConversations(sortedConversations)
        setLoading(false)
      })

      return () => unsubscribe()
    } catch (error) {
      console.error('Error fetching conversations:', error)
      setLoading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newMessage.trim() || !selectedConversation || !userData) return

    setSending(true)

    try {
      const receiverId = selectedConversation.participantIds.find((id) => id !== userData.id)
      const receiverName = receiverId
        ? selectedConversation.participantNames[receiverId]
        : 'Unknown'

      // Add message to Firestore
      await addDoc(collection(db, 'messages'), {
        conversationId: selectedConversation.id,
        senderId: userData.id,
        senderName: userData.fullName,
        receiverId,
        receiverName,
        content: newMessage.trim(),
        timestamp: serverTimestamp(),
        read: false,
        type: 'text',
      })

      // Update conversation last message
      await updateDoc(doc(db, 'conversations', selectedConversation.id), {
        lastMessage: newMessage.trim(),
        lastMessageAt: serverTimestamp(),
        [`unreadCount.${receiverId}`]: (selectedConversation.unreadCount[receiverId!] || 0) + 1,
      })

      setNewMessage('')
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  const getOtherParticipant = (conversation: Conversation) => {
    if (!userData) return { name: 'Unknown', photo: '' }

    const otherUserId = conversation.participantIds.find((id) => id !== userData.id)
    return {
      name: otherUserId && conversation.participantNames ? (conversation.participantNames[otherUserId] || 'Unknown') : 'Unknown',
      photo: otherUserId && conversation.participantPhotos ? (conversation.participantPhotos[otherUserId] || '') : '',
    }
  }

  const getTotalUnread = () => {
    if (!userData) return 0
    return conversations.reduce((sum, conv) => sum + (conv.unreadCount[userData.id] || 0), 0)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : userData?.role === 'admin' ? '/admin/dashboard' : '/cleaner/dashboard'}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  Messages
                </span>
                {getTotalUnread() > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
                    {getTotalUnread()}
                  </span>
                )}
              </div>
            </Link>
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : userData?.role === 'admin' ? '/admin/dashboard' : '/cleaner/dashboard'}
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ height: '75vh' }}>
          <div className="flex h-full">
            {/* Conversations List */}
            <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
              <div className="p-4 bg-gray-50 border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Conversations</h2>
              </div>

              {conversations.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-4xl mb-4">💬</p>
                  <p className="text-gray-600">No conversations yet</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Messages will appear here when you start chatting
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {conversations.map((conversation) => {
                    const other = getOtherParticipant(conversation)
                    const unreadCount = userData ? conversation.unreadCount[userData.id] || 0 : 0

                    return (
                      <button
                        key={conversation.id}
                        onClick={() => setSelectedConversation(conversation)}
                        className={`w-full p-4 text-left hover:bg-gray-50 transition ${
                          selectedConversation?.id === conversation.id ? 'bg-teal-50' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0">
                            {other.photo ? (
                              <img
                                src={other.photo}
                                alt={other.name}
                                className="w-12 h-12 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                                {other.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <div className="font-semibold text-gray-900 truncate">
                                {other.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                {formatTime(conversation.lastMessageAt)}
                              </div>
                            </div>
                            {conversation.jobType && (
                              <div className="text-xs text-teal-600 mb-1 capitalize">
                                {conversation.jobType} job
                              </div>
                            )}
                            <div className="flex items-center justify-between">
                              <div className="text-sm text-gray-600 truncate">
                                {conversation.lastMessage}
                              </div>
                              {unreadCount > 0 && (
                                <span className="ml-2 bg-teal-600 text-white text-xs font-bold px-2 py-1 rounded-full flex-shrink-0">
                                  {unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 flex flex-col">
              {selectedConversation ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const other = getOtherParticipant(selectedConversation)
                        return (
                          <>
                            {other.photo ? (
                              <img
                                src={other.photo}
                                alt={other.name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                                {other.name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <div className="font-semibold text-gray-900">{other.name}</div>
                              {selectedConversation.jobType && (
                                <div className="text-sm text-gray-600 capitalize">
                                  {selectedConversation.jobType} job
                                </div>
                              )}
                            </div>
                          </>
                        )
                      })()}
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((message) => {
                      const isOwn = message.senderId === userData?.id

                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[70%] ${
                              message.type === 'system'
                                ? 'w-full text-center'
                                : isOwn
                                ? 'bg-teal-600 text-white'
                                : 'bg-gray-200 text-gray-900'
                            } rounded-lg px-4 py-2`}
                          >
                            {message.type === 'system' ? (
                              <div className="text-sm text-gray-500 italic">{message.content}</div>
                            ) : (
                              <>
                                <div className="break-words">{message.content}</div>
                                <div
                                  className={`text-xs mt-1 ${
                                    isOwn ? 'text-teal-100' : 'text-gray-500'
                                  }`}
                                >
                                  {message.timestamp.toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                  {isOwn && message.read && ' • Read'}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input */}
                  <form onSubmit={handleSendMessage} className="p-4 bg-gray-50 border-t border-gray-200">
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                        disabled={sending}
                      />
                      <button
                        type="submit"
                        disabled={sending || !newMessage.trim()}
                        className="bg-teal-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sending ? 'Sending...' : 'Send'}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-6xl mb-4">💬</p>
                    <p className="text-xl font-semibold text-gray-900 mb-2">Select a conversation</p>
                    <p className="text-gray-600">
                      Choose a conversation from the list to start messaging
                    </p>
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
