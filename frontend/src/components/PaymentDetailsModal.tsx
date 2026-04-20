import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

interface Details {
  bank: string
  card: string
  holder: string
}

interface Props {
  orderId: number
  serviceTitle: string
  onClose: () => void
  onSent: () => void
}

export default function PaymentDetailsModal({ orderId, serviceTitle, onClose, onSent }: Props) {
  const [data, setData] = useState<{ details: Details; seller_name: string; price: number } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.get(`/orders/${orderId}/seller-payment`)
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Реквизиттер жүктелмеді'))
  }, [orderId])

  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const confirm = async () => {
    setLoading(true)
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'payment_sent' })
      toast.success('Растама жіберілді! Продавец тексереді.')
      onSent()
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Қате')
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm">
        {/* Header */}
        <div className="bg-indigo-600 text-white rounded-t-xl px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Төлем реквизиттері</h2>
            <button onClick={onClose} className="text-indigo-200 hover:text-white text-xl leading-none">✕</button>
          </div>
          <p className="text-indigo-200 text-xs mt-1 truncate">{serviceTitle}</p>
        </div>

        <div className="p-6">
          {error ? (
            <div className="text-center py-4">
              <p className="text-red-500 text-sm">{error}</p>
              <button onClick={onClose} className="mt-3 text-sm text-gray-500 hover:underline">Жабу</button>
            </div>
          ) : !data ? (
            <div className="text-center py-6 text-gray-400 text-sm">Жүктелуде...</div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-4">
                Төменгі реквизиттерге{' '}
                <span className="font-bold text-indigo-600 text-base">${data.price}</span>{' '}
                аударыңыз:
              </p>

              <div className="space-y-3 mb-5">
                <div className="bg-gray-50 rounded-lg p-4 border">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Банк</span>
                      <span className="text-sm font-medium text-gray-800">{data.details.bank}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between items-center">
                      <span className="text-xs text-gray-500">Карта / Телефон</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-bold text-gray-900">{data.details.card}</span>
                        <button onClick={() => copy(data.details.card)}
                          className="text-xs text-indigo-600 hover:underline">
                          {copied ? '✓' : 'Көшіру'}
                        </button>
                      </div>
                    </div>
                    <div className="border-t pt-2 flex justify-between items-center">
                      <span className="text-xs text-gray-500">Иесі</span>
                      <span className="text-sm font-medium text-gray-800">{data.details.holder}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                  <p className="text-xs text-yellow-700">
                    ⚠️ Аударғаннан кейін «Төлем жібердім» батырмасын басыңыз.
                    Продавец растағаннан кейін тапсырыс аяқталды болып саналады.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button onClick={confirm} disabled={loading}
                  className="w-full bg-green-600 text-white py-2.5 rounded font-medium hover:bg-green-700 disabled:opacity-50">
                  {loading ? 'Жіберілуде...' : '✓ Төлем жібердім'}
                </button>
                <button onClick={onClose}
                  className="w-full border py-2 rounded text-sm text-gray-600 hover:bg-gray-50">
                  Кейінірек
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
