import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { STATUS_COLORS, STATUS_LABELS } from '../constants'

interface AdminUser {
  id: number
  email: string
  name: string
  role: string
  is_banned: boolean
  created_at: string
}

interface AdminOrder {
  id: number
  service_title: string
  price: number
  status: string
  dispute_reason?: string
  requirements: string
  buyer_name: string
  seller_name: string
  created_at: string
}

type Tab = 'disputes' | 'orders' | 'users'

export default function AdminPage() {
  const user = useAuthStore(s => s.user)
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('disputes')
  const [users, setUsers] = useState<AdminUser[]>([])
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user || user.role !== 'admin') { navigate('/'); return }
    Promise.all([
      api.get('/admin/users').then(r => setUsers(r.data)),
      api.get('/admin/orders').then(r => setOrders(r.data)),
    ]).finally(() => setLoading(false))
  }, [user, navigate])

  const resolveDispute = async (id: number, resolution: 'completed' | 'rejected') => {
    try {
      await api.patch(`/orders/${id}/status`, { status: resolution })
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: resolution } : o))
      toast.success(resolution === 'completed' ? '✓ Клиент пайдасына шешілді' : '✓ Бас тартылды')
    } catch { toast.error('Қате') }
  }

  const deleteOrder = async (id: number) => {
    if (!confirm('Тапсырысты жою керек пе?')) return
    try {
      await api.delete(`/admin/orders/${id}`)
      setOrders(prev => prev.filter(o => o.id !== id))
      toast.success('Тапсырыс жойылды')
    } catch { toast.error('Қате') }
  }

  const toggleBan = async (u: AdminUser) => {
    const action = u.is_banned ? 'разбанить' : 'забанить'
    if (!confirm(`${u.name} пайдаланушысын ${action} керек пе?`)) return
    try {
      await api.patch(`/admin/users/${u.id}/ban`, { banned: !u.is_banned })
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_banned: !x.is_banned } : x))
      toast.success(u.is_banned ? `${u.name} бұғаты ашылды` : `${u.name} бұғатталды`)
    } catch { toast.error('Қате') }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">Жүктелуде...</div>

  const disputes = orders.filter(o => o.status === 'disputed')
  const stats = [
    { label: 'Қолданушылар',   value: users.length,                                  color: 'text-indigo-600',  bg: 'bg-indigo-50'  },
    { label: 'Тапсырыстар',    value: orders.length,                                 color: 'text-blue-600',    bg: 'bg-blue-50'    },
    { label: 'Аяқталған',      value: orders.filter(o => o.status === 'completed').length, color: 'text-green-600',   bg: 'bg-green-50'   },
    { label: 'Бұғатталған',    value: users.filter(u => u.is_banned).length,         color: 'text-red-600',     bg: 'bg-red-50'     },
    { label: 'Даулар',         value: disputes.length,                               color: 'text-orange-600',  bg: 'bg-orange-50'  },
  ]

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'disputes', label: 'Даулар',        count: disputes.length },
    { key: 'orders',   label: 'Тапсырыстар',   count: orders.length   },
    { key: 'users',    label: 'Қолданушылар',  count: users.length    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Админ панель</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
          {stats.map(s => (
            <div key={s.label} className={`${s.bg} rounded-xl p-4 text-center`}>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex border-b mb-6">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium border-b-2 transition -mb-px
                ${tab === t.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t.label}
              {t.count !== undefined && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold
                  ${t.key === 'disputes' && t.count > 0 ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Disputes ── */}
        {tab === 'disputes' && (
          <div>
            {disputes.length === 0 ? (
              <div className="text-center py-20 text-gray-400">
                <p className="text-4xl mb-3">✓</p>
                <p>Белсенді даулар жоқ</p>
              </div>
            ) : (
              <div className="space-y-4">
                {disputes.map(o => (
                  <div key={o.id} className="bg-white rounded-xl border-l-4 border-orange-400 shadow-sm p-6">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-orange-500 font-bold">⚠️ Дау #{o.id}</span>
                          <span className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="font-semibold text-gray-900">{o.service_title}</p>
                        <div className="flex gap-4 mt-1 text-sm text-gray-500">
                          <span>Клиент: <strong className="text-gray-700">{o.buyer_name}</strong></span>
                          <span>Студент: <strong className="text-gray-700">{o.seller_name}</strong></span>
                          <span className="font-semibold text-indigo-600">${o.price}</span>
                        </div>
                        {o.requirements && (
                          <p className="text-xs text-gray-400 mt-1">Талап: "{o.requirements}"</p>
                        )}
                        <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
                          <p className="text-xs font-semibold text-orange-700 mb-1">Дау себебі:</p>
                          <p className="text-sm text-orange-800">{o.dispute_reason}</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button onClick={() => resolveDispute(o.id, 'completed')}
                          className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-green-700 font-medium">
                          ✓ Клиент пайдасына
                        </button>
                        <button onClick={() => resolveDispute(o.id, 'rejected')}
                          className="bg-red-500 text-white px-5 py-2 rounded-lg text-sm hover:bg-red-600 font-medium">
                          ✕ Бас тарту
                        </button>
                        <button onClick={() => deleteOrder(o.id)}
                          className="border border-gray-300 text-gray-500 px-5 py-2 rounded-lg text-sm hover:bg-gray-50">
                          Жою
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Orders ── */}
        {tab === 'orders' && (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['#', 'Қызмет', 'Клиент', 'Студент', 'Баға', 'Статус', 'Күні', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 text-gray-400 text-xs font-mono">{o.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[160px]">
                      <p className="truncate">{o.service_title}</p>
                      {o.status === 'disputed' && (
                        <p className="text-xs text-orange-500 truncate mt-0.5">{o.dispute_reason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{o.buyer_name}</td>
                    <td className="px-4 py-3 text-gray-600">{o.seller_name}</td>
                    <td className="px-4 py-3 font-bold text-indigo-600">${o.price}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[o.status] || 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABELS[o.status] || o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {new Date(o.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteOrder(o.id)}
                        className="text-xs text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded transition">
                        Жою
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['#', 'Аты', 'Email', 'Рөл', 'Статус', 'Тіркелген', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map(u => (
                  <tr key={u.id} className={`hover:bg-gray-50 transition ${u.is_banned ? 'bg-red-50/30' : ''}`}>
                    <td className="px-4 py-3 text-gray-400 text-xs font-mono">{u.id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white
                          ${u.is_banned ? 'bg-red-400' : u.role === 'student' ? 'bg-indigo-400' : u.role === 'admin' ? 'bg-purple-400' : 'bg-gray-400'}`}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span className={`font-medium ${u.is_banned ? 'text-red-400 line-through' : 'text-gray-900'}`}>{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium
                        ${u.role === 'admin'   ? 'bg-purple-100 text-purple-700'
                        : u.role === 'student' ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.is_banned
                        ? <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-600 font-medium">🚫 Бұғатталған</span>
                        : <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-600 font-medium">✓ Белсенді</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {u.role !== 'admin' && (
                        <button onClick={() => toggleBan(u)}
                          className={`text-xs px-3 py-1 rounded transition font-medium
                            ${u.is_banned
                              ? 'bg-green-50 text-green-600 hover:bg-green-100'
                              : 'bg-red-50 text-red-500 hover:bg-red-100'}`}>
                          {u.is_banned ? 'Бұғатты ашу' : 'Бұғаттау'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
