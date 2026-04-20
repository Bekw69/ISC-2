import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { STATUS_COLORS, STATUS_LABELS, type Order } from '../constants'

const STATUS_ICON: Record<string, string> = {
  pending:      '🕐',
  accepted:     '✅',
  work_done:    '📦',
  payment_sent: '💸',
  completed:    '🎉',
  rejected:     '❌',
  disputed:     '⚠️',
}

export default function IncomingOrdersPage() {
  const user     = useAuthStore(s => s.user)
  const navigate = useNavigate()
  const [orders, setOrders]   = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    api.get('/orders/incoming').then(r => setOrders(r.data)).finally(() => setLoading(false))
  }, [user, navigate])

  const updateStatus = async (id: number, status: string) => {
    try {
      await api.patch(`/orders/${id}/status`, { status })
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: status as Order['status'] } : o))
      toast.success(STATUS_LABELS[status] ?? status)
    } catch (e: any) {
      toast.error(e.response?.data?.message ?? 'Қате')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Жүктелуде...</div>
  )

  const active    = orders.filter(o => !['completed','rejected'].includes(o.status))
  const completed = orders.filter(o => o.status === 'completed')
  const rejected  = orders.filter(o => o.status === 'rejected')

  const stats = [
    { label: 'Барлық',       value: orders.length,    color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Белсенді',     value: active.length,    color: 'text-blue-600',   bg: 'bg-blue-50'   },
    { label: 'Аяқталған',    value: completed.length, color: 'text-green-600',  bg: 'bg-green-50'  },
    { label: 'Бас тартылды', value: rejected.length,  color: 'text-red-500',    bg: 'bg-red-50'    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Кіріс тапсырыстар</h1>
            <p className="text-sm text-gray-500 mt-0.5">Сіздің қызметтеріңізге келген тапсырыстар</p>
          </div>
          <Link to="/settings"
            className="flex items-center gap-2 text-sm border border-gray-200 bg-white text-gray-600 px-4 py-2 rounded-lg hover:border-indigo-300 hover:text-indigo-600 transition">
            ⚙ Реквизиттер
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl border p-16 text-center">
            <p className="text-5xl mb-4">📥</p>
            <p className="text-gray-500 font-medium">Тапсырыстар жоқ</p>
            <p className="text-sm text-gray-400 mt-1">Қызметтеріңізді жарнамалаңыз</p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {stats.map(s => (
                <div key={s.label} className={`${s.bg} rounded-xl p-4 text-center`}>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Orders */}
            <div className="space-y-3">
              {orders.map(o => (
                <div key={o.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden
                  ${o.status === 'disputed' ? 'border-orange-200' : 'border-gray-100'}`}>

                  {/* Color bar */}
                  <div className={`h-1 ${
                    o.status === 'completed'    ? 'bg-green-400'  :
                    o.status === 'rejected'     ? 'bg-red-400'    :
                    o.status === 'disputed'     ? 'bg-orange-400' :
                    o.status === 'work_done'    ? 'bg-purple-400' :
                    o.status === 'payment_sent' ? 'bg-teal-400'   :
                    o.status === 'accepted'     ? 'bg-blue-400'   : 'bg-yellow-300'
                  }`} />

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{STATUS_ICON[o.status] ?? '📋'}</span>
                          <h2 className="font-semibold text-gray-900 truncate">{o.service_title}</h2>
                        </div>
                        <p className="text-sm text-gray-500 ml-7">Клиент: <strong>{o.buyer_name}</strong></p>
                        {o.requirements && (
                          <p className="text-sm text-gray-600 ml-7 mt-1.5 italic line-clamp-2">"{o.requirements}"</p>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-bold text-indigo-600">${o.price}</p>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium mt-1 inline-block
                          ${STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                          {STATUS_LABELS[o.status] ?? o.status}
                        </span>
                      </div>
                    </div>

                    {/* Status messages */}
                    {o.status === 'payment_sent' && (
                      <div className="mt-3 bg-teal-50 border border-teal-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs text-teal-700 font-medium">
                          💸 Клиент төлем жібергенін растады. Тексеріп растаңыз.
                        </p>
                      </div>
                    )}
                    {o.status === 'work_done' && (
                      <div className="mt-3 bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs text-purple-700">📦 Клиент реквизиттеріңізді қарап аударым жасауын күтуде...</p>
                      </div>
                    )}
                    {o.status === 'disputed' && o.dispute_reason && (
                      <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs font-semibold text-orange-700">⚠️ Дау себебі:</p>
                        <p className="text-xs text-orange-700 mt-0.5">{o.dispute_reason}</p>
                        <p className="text-xs text-orange-400 mt-1">Әкімші шешім қабылдайды.</p>
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                      <p className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}</p>
                      <div className="flex gap-2">
                        {o.status === 'pending' && <>
                          <button onClick={() => updateStatus(o.id, 'accepted')}
                            className="bg-green-600 text-white text-xs px-4 py-1.5 rounded-lg hover:bg-green-700 font-medium transition">
                            ✓ Қабылдау
                          </button>
                          <button onClick={() => updateStatus(o.id, 'rejected')}
                            className="bg-red-500 text-white text-xs px-4 py-1.5 rounded-lg hover:bg-red-600 font-medium transition">
                            ✕ Бас тарту
                          </button>
                        </>}
                        {o.status === 'accepted' && (
                          <button onClick={() => updateStatus(o.id, 'work_done')}
                            className="bg-purple-600 text-white text-xs px-4 py-1.5 rounded-lg hover:bg-purple-700 font-medium transition">
                            📦 Жұмыс аяқталды
                          </button>
                        )}
                        {o.status === 'work_done' && (
                          <span className="text-xs text-gray-400 italic">Клиент аударымын күтуде...</span>
                        )}
                        {o.status === 'payment_sent' && (
                          <button onClick={() => updateStatus(o.id, 'completed')}
                            className="bg-green-600 text-white text-xs px-5 py-1.5 rounded-lg hover:bg-green-700 font-medium transition">
                            ✓ Төлемді растау
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
