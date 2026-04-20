import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api/client'
import { type Service, type Review } from '../constants'
import Stars from '../components/Stars'

interface Profile {
  id: number
  name: string
  role: string
  is_banned: boolean
  created_at: string
  service_count: number
  avg_rating: number
  review_count: number
}

const ROLE: Record<string, { text: string; cls: string }> = {
  student: { text: 'Студент', cls: 'bg-blue-100 text-blue-700' },
  client:  { text: 'Клиент',  cls: 'bg-gray-100 text-gray-600' },
  admin:   { text: 'Админ',   cls: 'bg-purple-100 text-purple-700' },
}

type Tab = 'services' | 'reviews'

export default function ProfilePage() {
  const { id } = useParams()
  const [profile, setProfile]   = useState<Profile | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [reviews, setReviews]   = useState<(Review & { service_title: string })[]>([])
  const [tab, setTab]           = useState<Tab>('services')
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.get(`/users/${id}`).then(r => setProfile(r.data)),
      api.get(`/users/${id}/services`).then(r => setServices(r.data)),
      api.get(`/users/${id}/reviews`).then(r => setReviews(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Жүктелуде...</div>
  )
  if (!profile) return (
    <div className="flex items-center justify-center min-h-[60vh] text-gray-400">Табылмады</div>
  )

  const role = ROLE[profile.role] ?? { text: profile.role, cls: 'bg-gray-100 text-gray-600' }
  const initials = profile.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const since = new Date(profile.created_at).toLocaleDateString('ru-RU', { year: 'numeric', month: 'long' })

  const stats = profile.role === 'student' ? [
    { label: 'Қызмет',  value: profile.service_count },
    { label: 'Пікір',   value: profile.review_count  },
    { label: 'Рейтинг', value: profile.review_count > 0 ? `${profile.avg_rating} ★` : '—' },
  ] : []

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="w-20 h-20 rounded-2xl bg-white/20 border-2 border-white/30 flex items-center justify-center text-3xl font-bold text-white flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="text-2xl font-bold text-white">{profile.name}</h1>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${role.cls}`}>{role.text}</span>
                {profile.is_banned && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-red-100 text-red-600 font-medium">🚫 Бұғатталған</span>
                )}
              </div>
              <p className="text-indigo-200 text-sm">{since} бастап мүше</p>

              {stats.length > 0 && (
                <div className="flex items-center gap-6 mt-5 flex-wrap">
                  {stats.map((s, i) => (
                    <div key={s.label} className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-white">{s.value}</p>
                        <p className="text-xs text-indigo-200 mt-0.5">{s.label}</p>
                      </div>
                      {i < stats.length - 1 && <div className="w-px h-8 bg-white/20" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        {profile.role === 'student' ? (
          <>
            {/* Tabs */}
            <div className="flex border-b mb-6">
              {([
                { key: 'services' as Tab, label: 'Қызметтер', count: services.length },
                { key: 'reviews'  as Tab, label: 'Пікірлер',  count: reviews.length  },
              ]).map(t => (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium border-b-2 transition -mb-px
                    ${tab === t.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                  {t.label}
                  <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{t.count}</span>
                </button>
              ))}
            </div>

            {/* ── Services tab ── */}
            {tab === 'services' && (
              services.length === 0
                ? <Empty icon="🛠" text="Қызметтер жоқ" />
                : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {services.map(s => (
                      <Link key={s.id} to={`/services/${s.id}`}
                        className="bg-white rounded-xl border border-gray-200 hover:shadow-md hover:border-indigo-200 transition p-5 flex flex-col gap-3">
                        <div className="flex items-start justify-between">
                          <span className="text-xs bg-indigo-50 text-indigo-600 font-medium px-2.5 py-1 rounded-full">{s.category}</span>
                          <span className="font-bold text-indigo-600 text-lg">${s.price}</span>
                        </div>
                        <h3 className="font-semibold text-gray-900 line-clamp-2 leading-snug">{s.title}</h3>
                        <p className="text-xs text-gray-500 line-clamp-3 flex-1">{s.description}</p>
                        <div className="pt-3 border-t flex items-center justify-between">
                          {s.review_count > 0
                            ? <Stars rating={s.avg_rating} count={s.review_count} />
                            : <span className="text-xs text-gray-400">Пікірлер жоқ</span>}
                        </div>
                      </Link>
                    ))}
                  </div>
            )}

            {/* ── Reviews tab ── */}
            {tab === 'reviews' && (
              reviews.length === 0
                ? <Empty icon="💬" text="Пікірлер жоқ" />
                : <>
                    {/* Rating summary */}
                    <div className="bg-white rounded-xl border p-6 flex items-center gap-8 mb-6">
                      <div className="text-center flex-shrink-0">
                        <p className="text-5xl font-bold text-gray-900">{profile.avg_rating}</p>
                        <div className="text-yellow-400 text-2xl mt-1">
                          {'★'.repeat(Math.round(Number(profile.avg_rating)))}
                          {'☆'.repeat(5 - Math.round(Number(profile.avg_rating)))}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{profile.review_count} пікір</p>
                      </div>
                      <div className="flex-1 space-y-2">
                        {[5,4,3,2,1].map(star => {
                          const cnt = reviews.filter(r => r.rating === star).length
                          const pct = reviews.length ? Math.round((cnt / reviews.length) * 100) : 0
                          return (
                            <div key={star} className="flex items-center gap-3 text-xs">
                              <span className="text-gray-500 w-2 text-right">{star}</span>
                              <span className="text-yellow-400">★</span>
                              <div className="flex-1 bg-gray-100 rounded-full h-2">
                                <div className="bg-yellow-400 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-gray-400 w-4 text-right">{cnt}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {reviews.map(r => (
                        <div key={r.id} className="bg-white rounded-xl border p-5">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-bold text-indigo-600">
                                {r.reviewer_name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-gray-800">{r.reviewer_name}</p>
                                <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <Stars rating={r.rating} />
                          </div>
                          <p className="text-xs font-medium text-indigo-500 mb-1">{r.service_title}</p>
                          {r.comment && <p className="text-sm text-gray-600">{r.comment}</p>}
                        </div>
                      ))}
                    </div>
                  </>
            )}
          </>
        ) : (
          <Empty icon="👤" text="Бұл пайдаланушы клиент рөлінде" />
        )}
      </div>
    </div>
  )
}

function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="text-center py-20 text-gray-400">
      <p className="text-4xl mb-3">{icon}</p>
      <p>{text}</p>
    </div>
  )
}
