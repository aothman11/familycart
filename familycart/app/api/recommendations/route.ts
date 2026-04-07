import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const { listId, familyId } = await req.json()
    const supabase = await createServerSupabaseClient()

    // ١ — جلب العناصر الحالية بالقائمة
    const { data: currentItems } = await supabase
      .from('items')
      .select('name, category')
      .eq('list_id', listId)
      .eq('is_checked', false)

    // ٢ — جلب سجل المشتريات (آخر 90 يوم)
    const since = new Date()
    since.setDate(since.getDate() - 90)

    const { data: history } = await supabase
      .from('purchase_history')
      .select('items_snapshot, completed_at')
      .eq('family_id', familyId)
      .gte('completed_at', since.toISOString())
      .order('completed_at', { ascending: false })
      .limit(10)

    // ٣ — تجميع تكرار المنتجات
    const freq: Record<string, { count: number; lastDate: string }> = {}
    history?.forEach((record) => {
      const items: Array<{ name: string }> = record.items_snapshot ?? []
      items.forEach((item) => {
        if (!freq[item.name]) freq[item.name] = { count: 0, lastDate: record.completed_at }
        freq[item.name].count += 1
      })
    })

    // ترتيب تنازلي حسب التكرار
    const historySummary = Object.entries(freq)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 20)
      .map(([name, { count, lastDate }]) => {
        const days = Math.floor((Date.now() - new Date(lastDate).getTime()) / 86400000)
        return `- ${name}: اشتري ${count} ${count === 1 ? 'مرة' : 'مرات'}، آخرها قبل ${days} يوم`
      })
      .join('\n')

    const currentMonth = new Date().toLocaleDateString('ar-SA', { month: 'long' })
    const currentListText = currentItems?.map((i) => i.name).join('، ') || 'القائمة فارغة'

    // ٤ — بناء الـ Prompt
    const prompt = `أنت مساعد تسوق ذكي لعائلة عربية.
الشهر الحالي: ${currentMonth}
القائمة الحالية: ${currentListText}

سجل المشتريات (آخر 90 يوم):
${historySummary || 'لا يوجد سجل سابق'}

المطلوب: اقترح 5 منتجات مفيدة للعائلة مع مراعاة:
- المنتجات الغائبة عن القائمة الحالية رغم تكرار شرائها
- المنتجات التكاملية (مثل: باستا → صلصة)
- الموسم والشهر الحالي

أجب بـ JSON فقط، بدون أي نص قبله أو بعده:
{"suggestions":[{"name":"...","reason":"...","category":"...","icon":"..."}]}`

    // ٥ — استدعاء Claude API
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    const aiData = await anthropicRes.json()
    const text = aiData.content?.[0]?.text ?? '{}'

    // ٦ — تنظيف الرد وإرجاع JSON
    const clean = text.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)

    return NextResponse.json(parsed)
  } catch (err) {
    console.error('Recommendations error:', err)
    return NextResponse.json({ suggestions: [] }, { status: 500 })
  }
}
