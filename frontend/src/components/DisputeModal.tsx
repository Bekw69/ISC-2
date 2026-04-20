import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

interface Props {
  orderId: number
  serviceTitle: string
  onClose: () => void
  onSuccess: () => void
}

export default function DisputeModal({ orderId, serviceTitle, onClose, onSuccess }: Props) {
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) { toast.error('Себепті жазыңыз'); return }
    setLoading(true)
    try {
      await api.post(`/orders/${orderId}/dispute`, { reason })
      toast.success('Дау ашылды')
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Қате')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Дау ашу</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded p-3 mb-4">
          <p className="text-xs text-orange-700">
            ⚠️ Дау ашылған соң тапсырыс тоқтатылады және әкімші шешім қабылдайды.
          </p>
        </div>
        <p className="text-sm text-gray-500 mb-3 truncate">{serviceTitle}</p>
        <form onSubmit={submit} className="space-y-4">
          <textarea
            className="w-full border rounded px-3 py-2 text-sm h-28 focus:outline-none focus:border-orange-400 resize-none"
            placeholder="Мәселені сипаттаңыз..."
            value={reason}
            onChange={e => setReason(e.target.value)}
            required
          />
          <div className="flex gap-3">
            <button type="submit" disabled={loading}
              className="flex-1 bg-orange-500 text-white py-2 rounded hover:bg-orange-600 disabled:opacity-50 text-sm">
              {loading ? 'Жіберілуде...' : 'Дау ашу'}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 border py-2 rounded hover:bg-gray-50 text-sm">
              Бас тарту
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
