'use client'

import { useState, useRef } from 'react'
import { storage } from '@/lib/firebase/config'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import toast from 'react-hot-toast'
import Image from 'next/image'

interface ClientFeedbackPhotoUploadProps {
  jobId: string
  onPhotosChange: (urls: string[]) => void
  maxPhotos?: number
}

export default function ClientFeedbackPhotoUpload({
  jobId,
  onPhotosChange,
  maxPhotos = 5,
}: ClientFeedbackPhotoUploadProps) {
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    if (photos.length + files.length > maxPhotos) {
      toast.error(`You can upload a maximum of ${maxPhotos} photos`)
      return
    }

    setUploading(true)
    const uploadedUrls: string[] = []

    try {
      for (const file of files) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image file`)
          continue
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is too large (max 5MB)`)
          continue
        }

        // Upload to Firebase Storage
        const timestamp = Date.now()
        const storageRef = ref(storage, `client-feedback/${jobId}/${timestamp}_${file.name}`)

        await uploadBytes(storageRef, file)
        const downloadUrl = await getDownloadURL(storageRef)
        uploadedUrls.push(downloadUrl)
      }

      const newPhotos = [...photos, ...uploadedUrls]
      setPhotos(newPhotos)
      onPhotosChange(newPhotos)

      toast.success(`${uploadedUrls.length} photo(s) uploaded successfully!`)
    } catch (error) {
      console.error('Error uploading photos:', error)
      toast.error('Failed to upload some photos')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index)
    setPhotos(newPhotos)
    onPhotosChange(newPhotos)
  }

  return (
    <div className="space-y-4">
      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {photos.map((photoUrl, index) => (
            <div key={index} className="relative group">
              <img
                src={photoUrl}
                alt={`Feedback photo ${index + 1}`}
                className="w-full h-24 object-cover rounded-lg border-2 border-gray-200"
              />
              <button
                type="button"
                onClick={() => removePhoto(index)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      {photos.length < maxPhotos && (
        <div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-teal-500 hover:bg-teal-50 transition-all flex items-center justify-center gap-2 text-gray-600 hover:text-teal-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <div className="animate-spin h-5 w-5 border-2 border-teal-600 border-t-transparent rounded-full" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Add Photos ({photos.length}/{maxPhotos})</span>
              </>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <p className="text-xs text-gray-500 mt-2 text-center">
            Upload photos of the completed work or any issues you noticed
          </p>
        </div>
      )}
    </div>
  )
}
