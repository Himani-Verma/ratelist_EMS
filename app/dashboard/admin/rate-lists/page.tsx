'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import DashboardHeader from '@/components/DashboardHeader'
import RateListTable from '@/components/admin/ratelists/RateListTable'
import RateListUploader from '@/components/admin/ratelists/RateListUploader'
import RateListVersions from '@/components/admin/ratelists/RateListVersions'

export default function RateListsPage() {
  const router = useRouter()
  const [showUploader, setShowUploader] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [selectedRateListId, setSelectedRateListId] = useState<string>('')
  const [uploadCategory, setUploadCategory] = useState<string>('')
  const [uploadRateListId, setUploadRateListId] = useState<string>('')
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Get user from localStorage
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem('ems_user')
      if (userStr) {
        setUser(JSON.parse(userStr))
      }
    }
  }, [])

  const handleViewVersions = (id: string) => {
    setSelectedRateListId(id)
    setShowVersions(true)
  }

  const handleUploadNewVersion = (id: string, category: string) => {
    setUploadRateListId(id)
    setUploadCategory(category)
    setShowUploader(true)
  }

  const handleSoftDelete = async (id: string, category: string) => {
    try {
      const response = await fetch(`/api/ratelists/${id}`, {
        method: 'DELETE'
      })
      
      const data = await response.json()
      
      if (data.success) {
        alert(`Rate list "${category}" has been deleted`)
        setRefreshTrigger(prev => prev + 1)
      } else {
        alert(`Failed to delete: ${data.message}`)
      }
    } catch (error) {
      console.error('Delete error:', error)
      alert('Failed to delete rate list')
    }
  }

  const handleUploadSuccess = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  if (!user) return null

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar userRole={user.role} userName={user.name} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader userRole={user.role} userName={user.name} />
        
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Rate Lists</h1>
                <p className="text-gray-600 mt-1">Manage rate lists and versions</p>
              </div>
              {user?.role === 'admin' && (
                <button
                  onClick={() => {
                    setUploadRateListId('')
                    setUploadCategory('')
                    setShowUploader(true)
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Upload Rate List
                </button>
              )}
            </div>

            {/* Table */}
            <RateListTable
              onViewVersions={handleViewVersions}
              onUploadNewVersion={handleUploadNewVersion}
              onSoftDelete={handleSoftDelete}
            />

            {/* Key */}
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Version Management:</span> All rate list changes are versioned. 
                You can view history and restore any previous version. Deleted rate lists are soft-deleted 
                and can be restored if needed.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showUploader && (
        <RateListUploader
          isOpen={showUploader}
          onClose={() => {
            setShowUploader(false)
            setUploadRateListId('')
            setUploadCategory('')
          }}
          onSuccess={handleUploadSuccess}
          existingRateListId={uploadRateListId}
          category={uploadCategory}
        />
      )}

      {showVersions && (
        <RateListVersions
          isOpen={showVersions}
          onClose={() => {
            setShowVersions(false)
            setSelectedRateListId('')
          }}
          rateListId={selectedRateListId}
        />
      )}
    </div>
  )
}

