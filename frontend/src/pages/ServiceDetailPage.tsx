import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { CATEGORIES, type Service, type Review } from '../constants'
import Stars from '../components/Stars'

export default function ServiceDetailPage() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const user     = useAuthStore(s => s.user)
  const [service, setService]           = useState<Service | null>(null)
  const [reviews, setReviews]           = useState<Review[]>([])
  const [requirements, setRequirements] = useState('')
  const [loading, setLoading]           = useState(false)
  const [editing, setEditing]           = useState(false)
  const [form, setForm] = useState({ title: '', description: '', price: '', category: '' })

  useEffect(() => {
    api.get(`/services/${id}`).then(r => {
      setService(r.data)
      const s = r.data
      setForm({ title: s.title, description: s.description, price: s.price, category: s.category })
    })
    api.get(`/reviews/service/${id}`).then(r => setReviews(r.data)).catch(() => {})
  }, [id])

  const hire = async () => {
    if (!user) { navigate('/login'); return }
    setLoading(true)
    try {
      await api.post('/orders', { service_id: id, requirements })
      toast.success('Жалдау сұранысы жіберілді!')
      navigate('/my-orders')
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Қате')
    } finally { setLoading(false) }
  }

  const update = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data } = await api.put(`/services/${id}`, form)
      setService(prev => prev ? { ...prev, ...data } : prev)
      setEditing(false)
      toast.success('Қызмет жаңартылды!')
    } catch { toast.error('Қате') }
  }

  const remove = async () => {
    if (!confirm('Бұл қызметті жою керек пе?')) return
    await api.delete(`/services/${id}`)
    toast.success('Жойылды')
    navigate('/')
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  if (!service) return (
    <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Жүктелуде...</div>
  )

  const isOwner = user?.id === service.seller_id

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-6 py-8">

        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-6 transition">
          ← Артқа
        </button>

        {editing ? (
          /* ── Edit form ── */
          <div className="bg-white rounded-xl border p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Қызметті өңдеу</h2>
            <form onSubmit={update} className="space-y-5">
              {[
                { label: 'Атауы', key: 'title', type: 'input' },
                { label: 'Сипаттама', key: 'description', type: 'textarea' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label}</label>
                  {f.type === 'textarea'
                    ? <textarea className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm h-28 focus:outline-none focus:border-indigo-400 resize-none" value={form[f.key as keyof typeof form]} onChange={set(f.key)} required />
                    : <input className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400" value={form[f.key as keyof typeof form]} onChange={set(f.key)} required />
                  }
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Категория</label>
                <select className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400" value={form.category} onChange={set('category')}>
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Баға ($)</label>
                <input className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400" type="number" min="1" value={form.price} onChange={set('price')} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition">Сақтау</button>
                <button type="button" onClick={() => setEditing(false)} className="flex-1 border border-gray-200 py-2.5 rounded-lg text-gray-600 hover:bg-gray-50 transition">Бас тарту</button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {/* ── Service card ── */}
            <div className="bg-white rounded-xl border overflow-hidden mb-6">
              {/* Header */}
              <div className="bg-gradient-to-br from-indigo-50 to-white border-b px-8 py-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <span className="inline-block text-xs bg-indigo-100 text-indigo-600 font-medium px-2.5 py-1 rounded-full mb-3">
                      {service.category}
                    </span>
                    <h1 className="text-2xl font-bold text-gray-900 leading-snug">{service.title}</h1>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <Link to={`/profile/${service.seller_id}`}
                        className="text-sm text-gray-500 hover:text-indigo-600 transition">
                        👤 {service.seller_name}
                      </Link>
                      {service.review_count > 0 && (
                        <Stars rating={service.avg_rating} count={service.review_count} />
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-bold text-indigo-600">${service.price}</p>
                  </div>
                </div>
              </div>

              <div className="px-8 py-6">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{service.description}</p>

                {/* Owner actions */}
                {isOwner && (
                  <div className="flex gap-3 mt-6 pt-6 border-t">
                    <button onClick={() => setEditing(true)}
                      className="flex-1 border border-indigo-200 text-indigo-600 py-2.5 rounded-lg hover:bg-indigo-50 font-medium transition text-sm">
                      ✏️ Өңдеу
                    </button>
                    <button onClick={remove}
                      className="flex-1 border border-red-200 text-red-500 py-2.5 rounded-lg hover:bg-red-50 font-medium transition text-sm">
                      🗑 Жою
                    </button>
                  </div>
                )}

                {/* Hire form */}
                {user?.role === 'client' && (
                  <div className="mt-6 pt-6 border-t">
                    <h2 className="font-semibold text-gray-800 mb-3">Жалдау сұранысы</h2>
                    <textarea
                      className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm mb-3 h-24 focus:outline-none focus:border-indigo-400 resize-none"
                      placeholder="Талаптарыңызды сипаттаңыз..."
                      value={requirements} onChange={e => setRequirements(e.target.value)} />
                    <button onClick={hire} disabled={loading}
                      className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition">
                      {loading ? 'Жіберілуде...' : '🚀 Жалдау'}
                    </button>
                  </div>
                )}

                {!user && (
                  <button onClick={() => navigate('/login')}
                    className="w-full mt-6 bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 transition">
                    Кіру керек
                  </button>
                )}
              </div>
            </div>

            {/* ── Reviews ── */}
            {reviews.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Пікірлер ({reviews.length})</h2>
                <div className="space-y-3">
                  {reviews.map(r => (
                    <div key={r.id} className="bg-white rounded-xl border p-5">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                            {r.reviewer_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{r.reviewer_name}</p>
                            <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <Stars rating={r.rating} />
                      </div>
                      {r.comment && <p className="text-sm text-gray-600 ml-11">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
