import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { CATEGORIES } from '../constants'

export default function PostServicePage() {
  const navigate = useNavigate()
  const user     = useAuthStore(s => s.user)
  const [form, setForm]     = useState({ title: '', description: '', price: '', category: 'Web Development' })
  const [loading, setLoading] = useState(false)

  if (!user || user.role !== 'student')
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-5xl mb-4">🔒</p>
          <p className="text-gray-500 font-medium">Тек студенттер қызмет қоса алады.</p>
        </div>
      </div>
    )

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/services', form)
      toast.success('Қызмет жарияланды!')
      navigate('/')
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Қате')
    } finally { setLoading(false) }
  }

  const selectedCat = CATEGORIES.find(c => c.value === form.category)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white">
        <div className="max-w-2xl mx-auto px-6 py-10">
          <h1 className="text-2xl font-bold mb-1">Қызмет жариялау</h1>
          <p className="text-indigo-200 text-sm">Дағдыларыңызды клиенттерге ұсыныңыз</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">
        <div className="bg-white rounded-xl border p-8">
          <form onSubmit={submit} className="space-y-5">

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Атауы</label>
              <input
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 transition"
                placeholder="Мысалы: Мен сіздің сайтыңызды жасаймын"
                value={form.title} onChange={set('title')} required />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Категория</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-2">
                {CATEGORIES.map(c => (
                  <button key={c.value} type="button" onClick={() => setForm({ ...form, category: c.value })}
                    className={`border rounded-lg p-2.5 text-center transition text-xs
                      ${form.category === c.value
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600'}`}>
                    <div className="text-xl mb-1">{c.icon}</div>
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Сипаттама</label>
              <textarea
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm h-32 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 resize-none transition"
                placeholder="Не ұсынатыныңызды толық сипаттаңыз..."
                value={form.description} onChange={set('description')} required />
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Баға ($)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input
                  className="w-full border border-gray-200 rounded-lg pl-8 pr-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 transition"
                  type="number" min="1" placeholder="50"
                  value={form.price} onChange={set('price')} required />
              </div>
            </div>

            {/* Preview */}
            {form.title && form.price && (
              <div className="bg-gray-50 border border-dashed border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">Алдын ала қарау</p>
                <div className="bg-white rounded-lg border p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                        {selectedCat?.icon} {selectedCat?.name}
                      </span>
                      <h3 className="font-semibold text-gray-900 mt-2 text-sm">{form.title}</h3>
                      {form.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{form.description}</p>
                      )}
                    </div>
                    <span className="font-bold text-indigo-600 text-lg ml-4">${form.price}</span>
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition text-sm">
              {loading ? 'Жариялануда...' : '🚀 Қызметті жариялау'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
