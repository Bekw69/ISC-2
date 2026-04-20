import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

interface PaymentDetails { bank: string; card: string; holder: string }

const ROLE_LABEL: Record<string, { text: string; cls: string }> = {
  student: { text: 'Студент', cls: 'bg-blue-100 text-blue-700' },
  client:  { text: 'Клиент',  cls: 'bg-gray-100 text-gray-600' },
  admin:   { text: 'Админ',   cls: 'bg-purple-100 text-purple-700' },
}

const inputCls = 'w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 transition'

export default function SettingsPage() {
  const { user, updateName } = useAuthStore()
  const navigate = useNavigate()

  const [payment, setPayment]     = useState<PaymentDetails>({ bank: '', card: '', holder: '' })
  const [nameInput, setNameInput] = useState('')
  const [editingName, setEditingName] = useState(false)

  const [savingName,    setSavingName]    = useState(false)
  const [savingPayment, setSavingPayment] = useState(false)
  const [fetching,      setFetching]      = useState(true)

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    setNameInput(user.name)
    api.get('/me').then(r => {
      if (r.data.payment_details) {
        try { setPayment(JSON.parse(r.data.payment_details)) } catch {}
      }
    }).finally(() => setFetching(false))
  }, [user, navigate])

  const setCard = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
    setPayment(p => ({ ...p, card: v }))
  }

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nameInput.trim()) return
    setSavingName(true)
    try {
      await api.put('/me/name', { name: nameInput.trim() })
      updateName(nameInput.trim())
      setEditingName(false)
      toast.success('Аты өзгертілді!')
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Қате')
    } finally { setSavingName(false) }
  }

  const savePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPayment(true)
    try {
      await api.put('/me/payment', { payment_details: payment })
      toast.success('Реквизиттер сақталды!')
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Қате')
    } finally { setSavingPayment(false) }
  }

  if (!user) return null
  if (fetching) return (
    <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Жүктелуде...</div>
  )

  const role     = ROLE_LABEL[user.role] ?? { text: user.role, cls: 'bg-gray-100 text-gray-600' }
  const initials = user.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white">
        <div className="max-w-2xl mx-auto px-6 py-10">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/30 flex items-center justify-center text-2xl font-bold flex-shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-xl font-bold">{user.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${role.cls}`}>{role.text}</span>
                <span className="text-indigo-200 text-sm">{user.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">

        {/* ── Profile card ── */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Профиль</h2>

          <div className="space-y-3">
            {/* Name row */}
            <div className="flex items-center justify-between py-2 border-b border-gray-50">
              <span className="text-sm text-gray-500 w-24 flex-shrink-0">Аты-жөні</span>
              {editingName ? (
                <form onSubmit={saveName} className="flex items-center gap-2 flex-1 ml-4">
                  <input
                    autoFocus
                    className={inputCls + ' flex-1'}
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    required
                  />
                  <button type="submit" disabled={savingName}
                    className="bg-indigo-600 text-white text-xs px-3 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium whitespace-nowrap transition">
                    {savingName ? '...' : 'Сақтау'}
                  </button>
                  <button type="button" onClick={() => { setEditingName(false); setNameInput(user.name) }}
                    className="text-xs text-gray-400 hover:text-gray-600 px-2 py-2 transition">
                    ✕
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-3 flex-1 ml-4 justify-between">
                  <span className="text-sm font-medium text-gray-800">{user.name}</span>
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-xs text-indigo-600 hover:text-indigo-700 border border-indigo-200 hover:border-indigo-400 px-3 py-1 rounded-lg transition font-medium">
                    ✏️ Өзгерту
                  </button>
                </div>
              )}
            </div>

            {/* Email row */}
            <div className="flex items-center justify-between py-2 border-b border-gray-50">
              <span className="text-sm text-gray-500 w-24">Email</span>
              <span className="text-sm font-medium text-gray-800 flex-1 ml-4">{user.email}</span>
            </div>

            {/* Role row */}
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-500 w-24">Рөл</span>
              <div className="flex-1 ml-4">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${role.cls}`}>{role.text}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Payment details (students only) ── */}
        {user.role === 'student' && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">Төлем реквизиттері</h2>
            <p className="text-xs text-gray-400 mb-6">
              Клиент тапсырысты орындап болғаннан кейін осы деректерді көреді және ақша аударады.
            </p>

            <form onSubmit={savePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Банк атауы</label>
                <input className={inputCls} placeholder="Kaspi Bank, Halyk Bank..."
                  value={payment.bank} onChange={e => setPayment(p => ({ ...p, bank: e.target.value }))} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Карта нөмірі немесе телефон</label>
                <input className={inputCls + ' font-mono'} placeholder="4400 1234 5678 9012"
                  value={payment.card} onChange={setCard} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Карта иесінің аты</label>
                <input className={inputCls + ' uppercase tracking-wide font-medium'} placeholder="КИМ АЛИБЕК"
                  value={payment.holder}
                  onChange={e => setPayment(p => ({ ...p, holder: e.target.value.toUpperCase() }))} required />
              </div>

              {/* Preview card */}
              {(payment.bank || payment.card || payment.holder) && (
                <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl p-5 text-white">
                  <p className="text-xs text-indigo-200 mb-3 font-medium uppercase tracking-wide">Алдын ала қарау</p>
                  <p className="text-sm font-semibold">{payment.bank || '—'}</p>
                  <p className="text-xl font-mono tracking-widest mt-2">{payment.card || '—'}</p>
                  <p className="text-sm text-indigo-200 mt-1">{payment.holder || '—'}</p>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
                <p className="text-xs text-blue-600">
                  ℹ️ Жұмысты «Аяқталды» деп белгілер алдында реквизиттеріңізді толтырыңыз.
                </p>
              </div>

              <button type="submit" disabled={savingPayment}
                className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition">
                {savingPayment ? 'Сақталуда...' : 'Реквизиттерді сақтау'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
