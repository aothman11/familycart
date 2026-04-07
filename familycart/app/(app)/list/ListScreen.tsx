'use client'

import { useState } from 'react'
import { useRealtimeList } from '@/hooks/useRealtimeList'
import type { Recommendation } from '@/types'

const CATEGORIES = ['خضار', 'لحوم', 'ألبان', 'مؤونة', 'منظفات', 'مخبوزات', 'أخرى']

interface Props {
  listId: string
  userId: string
  familyId: string
  listTitle: string
}

export default function ListScreen({ listId, userId, familyId, listTitle }: Props) {
  const { items, loading, toggleItem, addItem, checkedCount, total } = useRealtimeList(listId)
  const [newItemName, setNewItemName]         = useState('')
  const [newItemCategory, setNewItemCategory] = useState('أخرى')
  const [showAdd, setShowAdd]                 = useState(false)
  const [recs, setRecs]                       = useState<Recommendation[]>([])
  const [loadingRecs, setLoadingRecs]         = useState(false)
  const [activeFilter, setActiveFilter]       = useState('الكل')

  const pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0

  const filteredItems = activeFilter === 'الكل'
    ? items
    : items.filter((i) => i.category === activeFilter)

  const handleAdd = async () => {
    if (!newItemName.trim()) return
    await addItem(newItemName.trim(), newItemCategory, userId)
    setNewItemName('')
    setShowAdd(false)
  }

  const fetchRecommendations = async () => {
    setLoadingRecs(true)
    try {
      const res  = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listId, familyId }),
      })
      const data = await res.json()
      setRecs(data.suggestions ?? [])
    } finally {
      setLoadingRecs(false)
    }
  }

  const addRecommendation = async (rec: Recommendation) => {
    await addItem(rec.name, rec.category, userId, 'ai_recommendation')
    setRecs((prev) => prev.filter((r) => r.name !== rec.name))
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
      جارٍ التحميل...
    </div>
  )

  return (
    <div dir="rtl" className="max-w-md mx-auto pb-24 font-sans">

      {/* ─── Header ─── */}
      <div className="sticky top-0 bg-white border-b border-gray-100 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-base font-medium text-gray-900">{listTitle}</h1>
          <span className="text-xs text-gray-400">{checkedCount} من {total}</span>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* ─── Category Filter ─── */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-none">
        {['الكل', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveFilter(cat)}
            className={`px-3 py-1 rounded-full text-xs whitespace-nowrap border transition-all ${
              activeFilter === cat
                ? 'bg-blue-50 text-blue-700 border-blue-200 font-medium'
                : 'border-gray-200 text-gray-500'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ─── Items ─── */}
      <div className="px-4 flex flex-col gap-2">
        {filteredItems.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-8">لا توجد عناصر</p>
        )}
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => toggleItem(item.id, item.is_checked, userId)}
            className={`flex items-center gap-3 p-3 rounded-xl border text-right w-full transition-all ${
              item.is_checked
                ? 'bg-gray-50 border-gray-100 opacity-60'
                : 'bg-white border-gray-200 hover:bg-gray-50'
            }`}
          >
            {/* Checkbox دائري */}
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
              item.is_checked ? 'bg-green-500 border-green-500' : 'border-gray-300'
            }`}>
              {item.is_checked && (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${item.is_checked ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                {item.name}
              </p>
              {item.quantity && (
                <p className="text-xs text-gray-400 mt-0.5">{item.quantity}</p>
              )}
            </div>

            {/* Badge مصدر التوصية */}
            {item.source === 'ai_recommendation' && (
              <span className="text-xs px-2 py-0.5 bg-purple-50 text-purple-600 rounded-full shrink-0">
                ذكاء اصطناعي
              </span>
            )}

            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full shrink-0">
              {item.category}
            </span>
          </button>
        ))}
      </div>

      {/* ─── Add Item Panel ─── */}
      {showAdd && (
        <div className="mx-4 mt-3 p-3 border border-dashed border-gray-300 rounded-xl">
          <input
            autoFocus
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="اسم المنتج..."
            className="w-full text-sm text-gray-900 bg-transparent outline-none mb-2"
          />
          <div className="flex gap-2 flex-wrap mb-3">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setNewItemCategory(cat)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                  newItemCategory === cat
                    ? 'bg-blue-50 text-blue-600 border-blue-200'
                    : 'border-gray-200 text-gray-500'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              className="flex-1 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg border border-green-200"
            >
              إضافة
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-sm text-gray-500 rounded-lg border border-gray-200"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* ─── AI Recommendations ─── */}
      {recs.length > 0 && (
        <div className="mx-4 mt-4">
          <p className="text-xs font-medium text-gray-400 mb-2">مقترحات ذكية ✨</p>
          <div className="flex flex-col gap-2">
            {recs.map((rec) => (
              <div
                key={rec.name}
                className="flex items-center gap-3 p-3 bg-purple-50 border border-purple-100 rounded-xl"
              >
                <span className="text-xl shrink-0">{rec.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{rec.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{rec.reason}</p>
                </div>
                <button
                  onClick={() => addRecommendation(rec)}
                  className="w-8 h-8 rounded-full border border-purple-200 bg-white text-purple-600 text-lg flex items-center justify-center shrink-0"
                >
                  +
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Bottom Action Bar ─── */}
      <div className="fixed bottom-0 right-0 left-0 max-w-md mx-auto px-4 pb-6 pt-3 bg-white border-t border-gray-100">
        <div className="flex gap-2">
          <button
            onClick={() => { setShowAdd(true); setRecs([]) }}
            className="flex-1 py-3 bg-blue-50 text-blue-700 text-sm font-medium rounded-xl border border-blue-100 transition-opacity active:opacity-70"
          >
            + إضافة منتج
          </button>
          <button
            onClick={fetchRecommendations}
            disabled={loadingRecs}
            className="px-4 py-3 bg-purple-50 text-purple-700 text-sm font-medium rounded-xl border border-purple-100 transition-opacity active:opacity-70 disabled:opacity-50"
          >
            {loadingRecs ? '...' : '✨ اقترح'}
          </button>
        </div>
      </div>

    </div>
  )
}
