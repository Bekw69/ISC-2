import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function Navbar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  return (
    <nav className="bg-white border-b px-8 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-8">
        <Link to="/" className="text-lg font-bold text-indigo-600">StudyGig</Link>
        <div className="flex items-center gap-5 text-sm text-gray-600">
          <Link to="/" className="hover:text-indigo-600">Басты бет</Link>
          <Link to="/services" className="hover:text-indigo-600">Қызметтер</Link>
          {user?.role === 'student' && (
            <>
              <Link to="/post-service" className="hover:text-indigo-600">Қызмет қосу</Link>
              <Link to="/incoming-orders" className="hover:text-indigo-600">Тапсырыстар</Link>
            </>
          )}
          {user?.role === 'client' && (
            <Link to="/my-orders" className="hover:text-indigo-600">Менің тапсырыстарым</Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className="hover:text-indigo-600">Админ</Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 text-sm">
        {user ? (
          <>
            <Link to={`/profile/${user.id}`}
              className="text-gray-600 hover:text-indigo-600 font-medium">
              {user.name}
            </Link>
            <Link to="/settings"
              className="text-gray-400 hover:text-indigo-600 border rounded px-2 py-1 text-xs">
              ⚙
            </Link>
            <button onClick={() => { logout(); navigate('/') }}
              className="border border-gray-300 text-gray-600 px-4 py-1.5 rounded hover:bg-gray-50">
              Шығу
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-gray-600 hover:text-indigo-600 px-3 py-1.5">Кіру</Link>
            <Link to="/register" className="bg-indigo-600 text-white px-4 py-1.5 rounded hover:bg-indigo-700">Тіркелу</Link>
          </>
        )}
      </div>
    </nav>
  )
}
