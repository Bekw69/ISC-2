import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

interface Props {
  orderId: number
  serviceTitle: string
  onClose: () => void
  onSuccess: () => void
}

export default function ReviewModal({ orderId, serviceTitle, onClose, onSuccess }: Props) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating) { toast.error('Жұлдыз таңдаңыз'); return }
    setLoading(true)
    try {
      await api.post('/reviews', { order_id: orderId, rating, comment })
      toast.success('Пікір жіберілді!')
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
          <h2 className="font-semibold text-gray-800">Пікір қалдыру</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <p className="text-sm text-gray-500 mb-4 truncate">{serviceTitle}</p>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                className={`text-3xl transition-transform hover:scale-110
                  ${n <= (hover || rating) ? 'text-yellow-400' : 'text-gray-200'}`}>
                ★
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-center text-xs text-gray-500">
              {['', 'Өте нашар', 'Нашар', 'Орташа', 'Жақсы', 'Өте жақсы'][rating]}
            </p>
          )}
          <textarea
            className="w-full border rounded px-3 py-2 text-sm h-24 focus:outline-none focus:border-indigo-400 resize-none"
            placeholder="Пікіріңізді жазыңыз..."
            value={comment}
            onChange={e => setComment(e.target.value)}
          />
          <div className="flex gap-3">
            <button type="submit" disabled={loading}
              className="flex-1 bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 disabled:opacity-50 text-sm">
              {loading ? 'Жіберілуде...' : 'Жіберу'}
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
