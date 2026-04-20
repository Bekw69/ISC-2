import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'
import { STATUS_COLORS, STATUS_LABELS, type Order } from '../constants'
import PaymentDetailsModal from '../components/PaymentDetailsModal'
import ReviewModal from '../components/ReviewModal'
import DisputeModal from '../components/DisputeModal'

type ModalState =
  | { type: 'payment'; order: Order }
  | { type: 'review';  order: Order }
  | { type: 'dispute'; order: Order }
  | null

const STATUS_ICON: Record<string, string> = {
  pending:      '🕐',
  accepted:     '✅',
  work_done:    '📦',
  payment_sent: '💸',
  completed:    '🎉',
  rejected:     '❌',
  disputed:     '⚠️',
}

export default function MyOrdersPage() {
  const user    = useAuthStore(s => s.user)
  const navigate = useNavigate()
  const [orders, setOrders]   = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState<ModalState>(null)

  const reload = () => api.get('/orders').then(r => setOrders(r.data))

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    api.get('/orders').then(r => setOrders(r.data)).finally(() => setLoading(false))
  }, [user, navigate])

  const cancel = async (id: number) => {
    if (!confirm('Тапсырысты болдырмау керек пе?')) return
    await api.delete(`/orders/${id}`)
    setOrders(prev => prev.filter(o => o.id !== id))
  }

  if (loading) return <PageLoader />

  const active    = orders.filter(o => !['completed','rejected'].includes(o.status))
  const completed = orders.filter(o => o.status === 'completed')
  const rejected  = orders.filter(o => o.status === 'rejected')

  const stats = [
    { label: 'Барлық',    value: orders.length,    color: 'text-indigo-600',  bg: 'bg-indigo-50'  },
    { label: 'Белсенді',  value: active.length,    color: 'text-blue-600',    bg: 'bg-blue-50'    },
    { label: 'Аяқталған', value: completed.length, color: 'text-green-600',   bg: 'bg-green-50'   },
    { label: 'Бас тартылды', value: rejected.length, color: 'text-red-500',   bg: 'bg-red-50'     },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Менің тапсырыстарым</h1>
            <p className="text-sm text-gray-500 mt-0.5">Сіздің барлық тапсырыстарыңыз</p>
          </div>
          <Link to="/services"
            className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 transition font-medium">
            + Жаңа тапсырыс
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl border p-16 text-center">
            <p className="text-5xl mb-4">📋</p>
            <p className="text-gray-500 font-medium mb-2">Тапсырыстар жоқ</p>
            <Link to="/services" className="text-indigo-600 hover:underline text-sm">Қызметтерді шолу →</Link>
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

                  {/* Top bar */}
                  <div className={`h-1 ${
                    o.status === 'completed'    ? 'bg-green-400' :
                    o.status === 'rejected'     ? 'bg-red-400'   :
                    o.status === 'disputed'     ? 'bg-orange-400':
                    o.status === 'work_done'    ? 'bg-purple-400':
                    o.status === 'payment_sent' ? 'bg-teal-400'  :
                    o.status === 'accepted'     ? 'bg-blue-400'  : 'bg-yellow-300'
                  }`} />

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{STATUS_ICON[o.status] ?? '📋'}</span>
                          <h2 className="font-semibold text-gray-900 truncate">{o.service_title}</h2>
                        </div>
                        <p className="text-sm text-gray-500 ml-7">{o.seller_name}</p>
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
                    {o.status === 'work_done' && (
                      <div className="mt-3 bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs text-purple-700 font-medium">
                          📦 Продавец жұмысты аяқтады — реквизиттерді қараңыз және аударым жасаңыз.
                        </p>
                      </div>
                    )}
                    {o.status === 'payment_sent' && (
                      <div className="mt-3 bg-teal-50 border border-teal-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs text-teal-700">💸 Продавец төлемді растауын күтуде...</p>
                      </div>
                    )}
                    {o.status === 'disputed' && o.dispute_reason && (
                      <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2.5">
                        <p className="text-xs font-semibold text-orange-700">⚠️ Дау себебі:</p>
                        <p className="text-xs text-orange-700 mt-0.5">{o.dispute_reason}</p>
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                      <p className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}</p>
                      <div className="flex gap-2 flex-wrap justify-end">
                        {o.status === 'pending' && (
                          <Btn variant="danger-ghost" onClick={() => cancel(o.id)}>Болдырмау</Btn>
                        )}
                        {o.status === 'work_done' && <>
                          <Btn variant="primary" onClick={() => setModal({ type: 'payment', order: o })}>
                            💳 Реквизиттер
                          </Btn>
                          <Btn variant="warning" onClick={() => setModal({ type: 'dispute', order: o })}>Дау</Btn>
                        </>}
                        {o.status === 'payment_sent' && (
                          <Btn variant="warning" onClick={() => setModal({ type: 'dispute', order: o })}>Дау ашу</Btn>
                        )}
                        {o.status === 'completed' && !o.has_review && (
                          <Btn variant="star" onClick={() => setModal({ type: 'review', order: o })}>★ Пікір қалдыру</Btn>
                        )}
                        {o.status === 'completed' && o.has_review && (
                          <span className="text-xs text-green-600 font-medium flex items-center gap-1">✓ Пікір жазылды</span>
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

      {modal?.type === 'payment' && (
        <PaymentDetailsModal orderId={modal.order.id} serviceTitle={modal.order.service_title}
          onClose={() => setModal(null)} onSent={() => { setModal(null); reload() }} />
      )}
      {modal?.type === 'review' && (
        <ReviewModal orderId={modal.order.id} serviceTitle={modal.order.service_title}
          onClose={() => setModal(null)} onSuccess={() => { setModal(null); reload() }} />
      )}
      {modal?.type === 'dispute' && (
        <DisputeModal orderId={modal.order.id} serviceTitle={modal.order.service_title}
          onClose={() => setModal(null)} onSuccess={() => { setModal(null); reload() }} />
      )}
    </div>
  )
}

type BtnVariant = 'primary' | 'danger-ghost' | 'warning' | 'star'
function Btn({ variant, onClick, children }: { variant: BtnVariant; onClick: () => void; children: React.ReactNode }) {
  const cls: Record<BtnVariant, string> = {
    primary:      'bg-indigo-600 text-white hover:bg-indigo-700',
    'danger-ghost': 'border border-red-200 text-red-500 hover:bg-red-50',
    warning:      'border border-orange-300 text-orange-500 hover:bg-orange-50',
    star:         'bg-yellow-400 text-white hover:bg-yellow-500',
  }
  return (
    <button onClick={onClick} className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${cls[variant]}`}>
      {children}
    </button>
  )
}

function PageLoader() {
  return <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Жүктелуде...</div>
}
