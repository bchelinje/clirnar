import { db } from '@/lib/firebase/config'
import { collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore'

/**
 * Create or get a conversation between two users
 */
export async function createOrGetConversation(
  userId1: string,
  userName1: string,
  userPhoto1: string,
  userId2: string,
  userName2: string,
  userPhoto2: string,
  jobId?: string,
  jobType?: string
): Promise<string> {
  try {
    // Check if conversation already exists
    const conversationsQuery = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId1)
    )

    const snapshot = await getDocs(conversationsQuery)
    const existingConversation = snapshot.docs.find((doc) => {
      const data = doc.data()
      return (
        data.participantIds.includes(userId2) &&
        (!jobId || data.jobId === jobId)
      )
    })

    if (existingConversation) {
      return existingConversation.id
    }

    // Create new conversation
    const conversationRef = await addDoc(collection(db, 'conversations'), {
      participantIds: [userId1, userId2],
      participantNames: {
        [userId1]: userName1,
        [userId2]: userName2,
      },
      participantPhotos: {
        [userId1]: userPhoto1 || '',
        [userId2]: userPhoto2 || '',
      },
      jobId: jobId || null,
      jobType: jobType || null,
      lastMessage: 'Conversation started',
      lastMessageAt: serverTimestamp(),
      unreadCount: {
        [userId1]: 0,
        [userId2]: 0,
      },
      createdAt: serverTimestamp(),
    })

    // Add system message
    await addDoc(collection(db, 'messages'), {
      conversationId: conversationRef.id,
      senderId: 'system',
      senderName: 'System',
      receiverId: userId2,
      receiverName: userName2,
      content: 'Conversation started. You can now message each other about this job.',
      timestamp: serverTimestamp(),
      read: false,
      type: 'system',
    })

    return conversationRef.id
  } catch (error) {
    console.error('Error creating conversation:', error)
    throw error
  }
}

/**
 * Send a system message to a conversation
 */
export async function sendSystemMessage(
  conversationId: string,
  message: string
): Promise<void> {
  try {
    await addDoc(collection(db, 'messages'), {
      conversationId,
      senderId: 'system',
      senderName: 'System',
      receiverId: '',
      receiverName: '',
      content: message,
      timestamp: serverTimestamp(),
      read: false,
      type: 'system',
    })
  } catch (error) {
    console.error('Error sending system message:', error)
    throw error
  }
}

/**
 * Get unread message count for a user
 */
export async function getUnreadCount(userId: string): Promise<number> {
  try {
    const conversationsQuery = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId)
    )

    const snapshot = await getDocs(conversationsQuery)
    let totalUnread = 0

    snapshot.docs.forEach((doc) => {
      const data = doc.data()
      totalUnread += data.unreadCount[userId] || 0
    })

    return totalUnread
  } catch (error) {
    console.error('Error getting unread count:', error)
    return 0
  }
}
