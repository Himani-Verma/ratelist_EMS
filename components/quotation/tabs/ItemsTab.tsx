'use client'

import { useState, useEffect, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { Plus, Copy, Trash2, Upload, Search } from 'lucide-react'
import { QuotationDraft, ValidationErrors, QuotationItem as ItemRow, AdditionalCharge } from '@/lib/types/quotation'
import ItemsTable from '../ItemsTable'
import AdditionalChargesList from '../AdditionalChargesList'
import RateListPicker from '../RateListPicker'
import { generateId } from '@/lib/quotation-calculations'
import { getCatalogGroups, searchCatalogParameters } from '@/lib/api/catalog'

interface ItemsTabProps {
  form: any
  errors: ValidationErrors
  mode: 'create' | 'edit' | 'view'
}

interface RateList {
  _id: string
  category: string
  testCount?: number
  lastUpdated: Date
}

// Debounce utility
function debounce<F extends (...args: any[]) => void>(fn: F, ms = 300) {
  let t: any;
  return (...args: Parameters<F>) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

const VALID_SERVICES = [
  'Water Testing',
  'Food Testing',
  'Environmental Testing',
  'Others'
] as const;

export default function ItemsTab({ 
  form, 
  errors, 
  mode 
}: ItemsTabProps) {
  const { register, watch, setValue } = form
  const [showRateListPicker, setShowRateListPicker] = useState(false)
  const [rateLists, setRateLists] = useState<RateList[]>([])
  const [loadingRateLists, setLoadingRateLists] = useState(false)
  const [selectedRateList, setSelectedRateList] = useState<string>('')
  const watchedValues = watch()

  // Service-aware catalog search state
  const [service, setService] = useState<string>('Food Testing')
  const [groups, setGroups] = useState<string[]>([])
  const [loadingGroups, setLoadingGroups] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<string>('')
  const [q, setQ] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Fetch rate lists on component mount
  useEffect(() => {
    const fetchRateLists = async () => {
      try {
        setLoadingRateLists(true)
        const response = await fetch('/api/ratelists')
        const data = await response.json()
        
        if (data.success) {
          setRateLists(data.rateLists || [])
        }
      } catch (error) {
        console.error('Failed to fetch rate lists:', error)
      } finally {
        setLoadingRateLists(false)
      }
    }

    fetchRateLists()
  }, [])

  // Load groups when service changes
  useEffect(() => {
    if (!service) {
      setGroups([])
      setSelectedGroup('')
      setResults([])
      return
    }

    const loadGroups = async () => {
      try {
        setLoadingGroups(true)
        setResults([]) // Clear search results
        setSelectedGroup('') // Reset group filter
        const data = await getCatalogGroups(service)
        setGroups(data.groups || [])
      } catch (error) {
        console.error('Failed to fetch groups:', error)
        setGroups([])
      } finally {
        setLoadingGroups(false)
      }
    }

    loadGroups()
  }, [service])

  // Update search when query or group changes (min 2 chars to search)
  useEffect(() => {
    if (!service || q.trim().length < 2) {
      setResults([])
      setLoadingSearch(false)
      setSearchError(null)
      return
    }

    const timeoutId = setTimeout(async () => {
      try {
        setLoadingSearch(true)
        setSearchError(null)
        console.log(`🔍 [UI] Searching: service="${service}", q="${q.trim()}", group="${selectedGroup || 'none'}"`)
        const response = await searchCatalogParameters({
          service,
          q: q.trim(),
          group: selectedGroup || undefined,
          limit: 20
        })
        console.log('🔍 [UI] Search response:', response) // Debug log
        console.log(`🔍 [UI] Items found: ${response.items?.length || 0}`)
        setResults(response.items || [])
        if (response.items && response.items.length === 0) {
          setSearchError(null) // No error, just no results
        }
      } catch (error) {
        console.error('Failed to search catalog:', error)
        const errorMsg = error instanceof Error ? error.message : String(error)
        console.error('Error details:', errorMsg)
        setSearchError(errorMsg)
        setResults([])
      } finally {
        setLoadingSearch(false)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [service, selectedGroup, q])

  const handleItemsChange = (items: ItemRow[]) => {
    setValue('items', items)
  }

  const handleAdditionalChargesChange = (charges: AdditionalCharge[]) => {
    setValue('additionalCharges', charges)
  }

  const handleExcelParse = (parsedItems: ItemRow[]) => {
    const currentItems = watchedValues.items || []
    const newItems = parsedItems.map((item, index) => ({
      ...item,
      id: generateId(),
      sNo: currentItems.length + index + 1
    }))
    setValue('items', [...currentItems, ...newItems])
  }

  // Disabled: Auto-insert from rate list selection
  const handleRateListChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const category = event.target.value
    setSelectedRateList(category)
    // No auto-insert - user must manually select items via search
  }

  // Add item from catalog search result
  const addFromCatalog = (item: any) => {
    const currentItems = watchedValues.items || []
    const newItem: ItemRow = {
      id: generateId(),
      sNo: currentItems.length + 1,
      sampleName: item.testName,
      testParameters: item.printableText ?? item.testName,
      noOfSamples: 1,
      unitPrice: 0,
      total: 0,
      // Optional metadata (hidden but stored)
      ...(item._id && { catalogId: item._id }),
      ...(item.unit && { unit: item.unit }),
      ...(item.tatDays && { tatDays: item.tatDays })
    }
    setValue('items', [...currentItems, newItem])
    // Clear search after adding
    setQ('')
    setResults([])
  }

  const isReadOnly = mode === 'view'

  return (
    <div className="space-y-6">
      {/* Rate List Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2" >
            <Upload className="w-5 h-5" />
            Rate List
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowRateListPicker(true)}
              disabled={isReadOnly}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              Upload Excel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-800" >
              Select Rate List
            </label>
            <select
              value={selectedRateList}
              onChange={handleRateListChange}
              disabled={isReadOnly || loadingRateLists}
              className="w-full px-4 py-3 rounded-lg border-2 bg-white text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 border-gray-300 focus:border-blue-500 focus:ring-blue-500 transition-colors disabled:opacity-50"
            >
              <option value="">
                {loadingRateLists ? 'Loading rate lists...' : 'Select a rate list'}
              </option>
              {rateLists.map((rateList) => (
                <option key={rateList._id} value={rateList.category}>
                  {rateList.category}
                  {rateList.testCount && ` (${rateList.testCount} tests)`}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Rate list selection no longer auto-adds items. Use search below to add items.
            </p>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-800" >
              Rate List File
            </label>
            <input
              type="file"
              accept=".xlsx,.xls"
              disabled={isReadOnly}
              className="w-full px-4 py-3 rounded-lg border-2 bg-white text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 border-gray-300 focus:border-blue-500 focus:ring-blue-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Catalog Search Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Search className="w-5 h-5" />
          Search & Add Items
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Service Selector */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-800">
              Service
            </label>
            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              disabled={isReadOnly}
              className="w-full px-4 py-3 rounded-lg border-2 bg-white text-gray-900 font-medium focus:outline-none focus:ring-2 border-gray-300 focus:border-blue-500 focus:ring-blue-500 transition-colors disabled:opacity-50"
            >
              {VALID_SERVICES.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
          </div>

          {/* Group Filter */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-800">
              Group (Optional)
            </label>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              disabled={isReadOnly || loadingGroups || !service}
              className="w-full px-4 py-3 rounded-lg border-2 bg-white text-gray-900 font-medium focus:outline-none focus:ring-2 border-gray-300 focus:border-blue-500 focus:ring-blue-500 transition-colors disabled:opacity-50"
            >
              <option value="">
                {loadingGroups ? 'Loading groups...' : 'All Groups'}
              </option>
              {groups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-800">
              Search Parameter
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                disabled={isReadOnly || !service}
                placeholder="Type to search (e.g., Histamine)"
                className="w-full pl-10 pr-4 py-3 rounded-lg border-2 bg-white text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 border-gray-300 focus:border-blue-500 focus:ring-blue-500 transition-colors disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* Search Results */}
        {loadingSearch && (
          <div className="text-sm text-gray-500 py-4">Searching...</div>
        )}

        {!loadingSearch && results.length > 0 && (
          <div className="border border-gray-200 rounded-lg max-h-96 overflow-y-auto bg-white">
            <div className="divide-y divide-gray-200">
              {results.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => addFromCatalog(item)}
                  disabled={isReadOnly}
                  className="w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-medium text-gray-900">{item.testName}</div>
                  {item.printableText && (
                    <div className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {item.printableText}
                    </div>
                  )}
                  <div className="text-xs text-gray-400 mt-1 flex gap-4">
                    {item.unit && <span>Unit: {item.unit}</span>}
                    {item.tatDays && <span>TAT: {item.tatDays} days</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {!loadingSearch && q.trim().length >= 2 && results.length === 0 && !searchError && (
          <div className="text-sm text-gray-500 py-4">
            No results found for &quot;{q}&quot; in {service}
            {selectedGroup && ` (Group: ${selectedGroup})`}
          </div>
        )}

        {!loadingSearch && q.trim().length > 0 && q.trim().length < 2 && (
          <div className="text-sm text-gray-400 py-4">
            Type at least 2 characters to search
          </div>
        )}

        {searchError && (
          <div className="text-sm text-red-600 py-4 bg-red-50 px-4 py-3 rounded-lg border border-red-200">
            <strong>Search Error:</strong> {searchError}
            <br />
            <span className="text-xs">Check console for details. Make sure data exists for {service}.</span>
          </div>
        )}
      </div>

      {/* Items Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2" >
            <Plus className="w-5 h-5" />
            Items & Services
          </h3>
          <button
            type="button"
            onClick={() => {
              const currentItems = watchedValues.items || []
              const newItem: ItemRow = {
                id: generateId(),
                sNo: currentItems.length + 1,
                sampleName: '',
                testParameters: '',
                noOfSamples: 1,
                unitPrice: 0,
                total: 0
              }
              setValue('items', [...currentItems, newItem])
            }}
            disabled={isReadOnly}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>

        <ItemsTable
          items={watchedValues.items || []}
          errors={errors}
          onChange={handleItemsChange}
          mode={mode}
        />

        {errors.items && (
          <p className="text-sm text-red-600">{String(errors.items?.message || "")}</p>
        )}
      </div>

      {/* Additional Charges */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2" >
          <Plus className="w-5 h-5" />
          Additional Charges (Sampling)
        </h3>

        <AdditionalChargesList
          charges={watchedValues.additionalCharges || []}
          errors={errors}
          onChange={handleAdditionalChargesChange}
          mode={mode}
        />

        {errors.additionalCharges && (
          <p className="text-sm text-red-600">{String(errors.additionalCharges?.message || "")}</p>
        )}
      </div>

      {/* Rate List Picker Modal */}
      {showRateListPicker && (
        <RateListPicker
          isOpen={showRateListPicker}
          onClose={() => setShowRateListPicker(false)}
          onSelect={(category) => {
            // Disabled: No auto-populate
            setSelectedRateList(category)
          }}
          onUpload={() => {}}
          onExcelParse={handleExcelParse}
        />
      )}
    </div>
  )
}
