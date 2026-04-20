import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

interface Props {
  orderId: number
  amount: number
  serviceTitle: string
  onClose: () => void
  onSuccess: () => void
}

export default function PaymentModal({ orderId, amount, serviceTitle, onClose, onSuccess }: Props) {
  const [form, setForm] = useState({ name: '', number: '', expiry: '', cvc: '' })
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value
    if (k === 'number') v = v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
    if (k === 'expiry') v = v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2')
    if (k === 'cvc') v = v.replace(/\D/g, '').slice(0, 3)
    setForm({ ...form, [k]: v })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post(`/orders/${orderId}/pay`)
      toast.success('Төлем сәтті өтті!')
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Қате')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm">
        <div className="bg-indigo-600 text-white rounded-t-xl px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">🔒 Қауіпсіз төлем</h2>
            <button onClick={onClose} className="text-indigo-200 hover:text-white">✕</button>
          </div>
          <p className="text-indigo-200 text-sm mt-1 truncate">{serviceTitle}</p>
          <p className="text-2xl font-bold mt-1">${amount}</p>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Карта иесінің аты</label>
            <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
              placeholder="JOHN DOE" value={form.name} onChange={set('name')} required />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Карта нөмірі</label>
            <input className="w-full border rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-indigo-400"
              placeholder="1234 5678 9012 3456" value={form.number} onChange={set('number')} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Мерзімі</label>
              <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
                placeholder="MM/YY" value={form.expiry} onChange={set('expiry')} required />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">CVC</label>
              <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
                placeholder="123" value={form.cvc} onChange={set('cvc')} required />
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-indigo-600 text-white py-2.5 rounded font-medium hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Өңделуде...' : `$${amount} төлеу`}
          </button>
          <p className="text-center text-xs text-gray-400">🔐 Демо мақсатта симуляция</p>
        </form>
      </div>
    </div>
  )
}
