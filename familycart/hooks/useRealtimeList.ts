'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/supabase/client'
import type { Item } from '@/types'

export function useRealtimeList(listId: string) {
  const [items, setItems]     = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  // جلب العناصر الأولي
  const fetchItems = useCallback(async () => {
    const { data } = await supabase
      .from('items')
      .select('*, user:added_by(name, avatar_url)')
      .eq('list_id', listId)
      .order('created_at', { ascending: true })
    setItems(data ?? [])
    setLoading(false)
  }, [listId, supabase])

  useEffect(() => {
    fetchItems()

    // الاشتراك في التحديثات الفورية
    const channel = supabase
      .channel(`list-${listId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'items', filter: `list_id=eq.${listId}` },
        (payload) => {
          setItems((prev) => [...prev, payload.new as Item])
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'items', filter: `list_id=eq.${listId}` },
        (payload) => {
          setItems((prev) =>
            prev.map((item) => item.id === payload.new.id ? { ...item, ...payload.new } : item)
          )
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'items', filter: `list_id=eq.${listId}` },
        (payload) => {
          setItems((prev) => prev.filter((item) => item.id !== payload.old.id))
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [listId, fetchItems, supabase])

  // تشطيب / إلغاء تشطيب عنصر
  const toggleItem = async (itemId: string, currentState: boolean, userId: string) => {
    // Optimistic update — التحديث الفوري قبل الرد من الخادم
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, is_checked: !currentState, checked_by: userId, checked_at: new Date().toISOString() }
          : item
      )
    )
    await supabase
      .from('items')
      .update({
        is_checked: !currentState,
        checked_by: !currentState ? userId : null,
        checked_at: !currentState ? new Date().toISOString() : null,
      })
      .eq('id', itemId)
  }

  // إضافة عنصر جديد
  const addItem = async (name: string, category: string, userId: string, source = 'manual') => {
    await supabase.from('items').insert({
      list_id: listId,
      added_by: userId,
      name,
      category,
      source,
    })
  }

  const checkedCount = items.filter((i) => i.is_checked).length

  return { items, loading, toggleItem, addItem, checkedCount, total: items.length }
}
