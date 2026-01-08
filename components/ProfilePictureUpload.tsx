'use client'

import { useState, useRef } from 'react'
import { storage, db } from '@/lib/firebase/config'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { doc, updateDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'
import Image from 'next/image'

interface ProfilePictureUploadProps {
  userId: string
  currentPhotoUrl?: string | null
  onUploadSuccess?: (url: string) => void
}

export default function ProfilePictureUpload({
  userId,
  currentPhotoUrl,
  onUploadSuccess,
}: ProfilePictureUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentPhotoUrl || null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB')
      return
    }

    // Show preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string)
    }
    reader.readAsDataURL(file)

    // Upload to Firebase Storage
    setUploading(true)
    try {
      const timestamp = Date.now()
      const storageRef = ref(storage, `profile-pictures/${userId}/${timestamp}_${file.name}`)

      await uploadBytes(storageRef, file)
      const downloadUrl = await getDownloadURL(storageRef)

      // Update user document
      await updateDoc(doc(db, 'users', userId), {
        profilePicture: downloadUrl,
        photoUrl: downloadUrl,
        updatedAt: new Date(),
      })

      toast.success('Profile picture updated!')
      if (onUploadSuccess) {
        onUploadSuccess(downloadUrl)
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error)
      toast.error('Failed to upload profile picture')
      setPreviewUrl(currentPhotoUrl || null)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6">
        {/* Profile Picture Preview */}
        <div className="relative">
          <div className="w-32 h-32 rounded-full overflow-hidden bg-gradient-to-br from-teal-100 to-cyan-100 border-4 border-white shadow-lg">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Profile"
                width={128}
                height={128}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg className="w-16 h-16 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-white border-t-transparent rounded-full" />
            </div>
          )}
        </div>

        {/* Upload Controls */}
        <div className="flex-1">
          <h3 className="text-lg font-bold text-gray-900 mb-2">Profile Picture</h3>
          <p className="text-sm text-gray-600 mb-4">
            Upload a professional photo. JPG, PNG or GIF. Max 5MB.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-6 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : previewUrl ? 'Change Photo' : 'Upload Photo'}
            </button>
            {previewUrl && !uploading && (
              <button
                onClick={() => {
                  setPreviewUrl(null)
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-all"
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>
    </div>
  )
}
