import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { CATEGORIES, type Service } from '../constants'
import Stars from '../components/Stars'

const FILTER_CATEGORIES = [
  { label: 'Барлық санаттар', value: '' },
  ...CATEGORIES.map(c => ({ label: c.name, value: c.value })),
]

const RATING_OPTIONS = [
  { label: 'Барлығы', value: '' },
  { label: '4+ ★', value: '4' },
  { label: '3+ ★', value: '3' },
  { label: '2+ ★', value: '2' },
]

export default function ServicesPage() {
  const [searchParams] = useSearchParams()
  const [services, setServices] = useState<Service[]>([])
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search)    params.set('search', search)
    if (category)  params.set('category', category)
    if (minPrice)  params.set('minPrice', minPrice)
    if (maxPrice)  params.set('maxPrice', maxPrice)
    if (minRating) params.set('minRating', minRating)
    api.get(`/services?${params}`).then(r => setServices(r.data)).finally(() => setLoading(false))
  }, [search, category, minPrice, maxPrice, minRating])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-8 flex gap-6">

        {/* Sidebar */}
        <aside className="w-56 flex-shrink-0 space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-5">
            <div className="flex items-center gap-2 font-semibold text-gray-700">
              <span>⚙</span> Фильтрлер
            </div>

            {/* Search */}
            <div>
              <p className="text-xs text-gray-500 font-medium mb-2">Іздеу</p>
              <div className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">🔍</span>
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Қызметтерді іздеу..."
                  className="w-full border border-gray-200 rounded px-2 pl-6 py-1.5 text-xs focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            {/* Categories */}
            <div>
              <p className="text-xs text-gray-500 font-medium mb-2">Категория</p>
              <div className="space-y-1">
                {FILTER_CATEGORIES.map(cat => (
                  <button key={cat.value} onClick={() => setCategory(cat.value)}
                    className={`block w-full text-left text-xs px-2 py-1.5 rounded transition
                      ${category === cat.value ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price range */}
            <div>
              <p className="text-xs text-gray-500 font-medium mb-2">Баға ($)</p>
              <div className="flex gap-1">
                <input type="number" min="0" placeholder="Мин" value={minPrice}
                  onChange={e => setMinPrice(e.target.value)}
                  className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-400" />
                <input type="number" min="0" placeholder="Макс" value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            {/* Rating filter */}
            <div>
              <p className="text-xs text-gray-500 font-medium mb-2">Рейтинг</p>
              <div className="space-y-1">
                {RATING_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => setMinRating(opt.value)}
                    className={`block w-full text-left text-xs px-2 py-1.5 rounded transition
                      ${minRating === opt.value ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reset */}
            {(search || category || minPrice || maxPrice || minRating) && (
              <button onClick={() => { setSearch(''); setCategory(''); setMinPrice(''); setMaxPrice(''); setMinRating('') }}
                className="w-full text-xs text-red-500 hover:text-red-600 py-1">
                Фильтрлерді тазалау
              </button>
            )}
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-4">{services.length} нәтиже</p>

          {loading ? (
            <div className="text-center py-20 text-gray-400">Жүктелуде...</div>
          ) : services.length === 0 ? (
            <div className="text-center py-20 text-gray-400">Қызметтер табылмады</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map(s => (
                <Link key={s.id} to={`/services/${s.id}`}
                  className="bg-white rounded-lg border border-gray-200 hover:shadow-md transition p-5 flex flex-col gap-2">
                  <div className="text-xs text-indigo-600 font-medium">{s.category}</div>
                  <h2 className="font-semibold text-gray-900 text-sm line-clamp-2">{s.title}</h2>
                  <p className="text-xs text-gray-500 line-clamp-3 flex-1">{s.description}</p>
                  <div className="flex items-center justify-between mt-2">
                    <Link to={`/profile/${s.seller_id}`} onClick={e => e.stopPropagation()}
                      className="text-xs text-gray-400 hover:text-indigo-600 hover:underline">
                      {s.seller_name}
                    </Link>
                    <span className="font-bold text-indigo-600">${s.price}</span>
                  </div>
                  {s.review_count > 0 && (
                    <Stars rating={s.avg_rating} count={s.review_count} />
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
