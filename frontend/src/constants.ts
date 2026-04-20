export interface Service {
  id: number
  title: string
  description: string
  price: number
  category: string
  seller_id: number
  seller_name: string
  avg_rating: number
  review_count: number
  created_at: string
}

export interface Order {
  id: number
  service_id: number
  service_title: string
  price: number
  requirements: string
  status: 'pending' | 'accepted' | 'work_done' | 'payment_sent' | 'completed' | 'rejected' | 'disputed'
  dispute_reason?: string
  has_review?: boolean
  created_at: string
  buyer_name?: string
  seller_name?: string
}

export interface Review {
  id: number
  order_id: number
  reviewer_id: number
  reviewer_name: string
  service_id: number
  rating: number
  comment: string
  created_at: string
}

export const CATEGORIES = [
  { name: 'Веб-разработка', icon: '💻', value: 'Web Development' },
  { name: 'Дизайн',         icon: '🎨', value: 'Design' },
  { name: 'Копирайтинг',    icon: '✍️', value: 'Writing' },
  { name: 'Маркетинг',      icon: '📈', value: 'Marketing' },
  { name: 'Видеомонтаж',    icon: '🎬', value: 'Video' },
  { name: 'Другое',         icon: '🔧', value: 'Other' },
]

export const STATUS_COLORS: Record<string, string> = {
  pending:       'bg-yellow-100 text-yellow-700',
  accepted:      'bg-blue-100 text-blue-700',
  work_done:     'bg-purple-100 text-purple-700',
  payment_sent:  'bg-teal-100 text-teal-700',
  completed:     'bg-green-100 text-green-700',
  rejected:      'bg-red-100 text-red-700',
  disputed:      'bg-orange-100 text-orange-700',
}

export const STATUS_LABELS: Record<string, string> = {
  pending:       'Күтуде',
  accepted:      'Қабылданды',
  work_done:     'Жұмыс аяқталды',
  payment_sent:  'Төлем жіберілді',
  completed:     'Аяқталды',
  rejected:      'Бас тартылды',
  disputed:      'Дауда',
}

export const INPUT_CLASS = 'w-full border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-400'
