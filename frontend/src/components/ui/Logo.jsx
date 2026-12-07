import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'

export default function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className={`flex items-center gap-2 text-xl font-extrabold ${light ? 'text-white' : 'text-brand-800'}`}>
      <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${light ? 'bg-white/20' : 'bg-brand-700'} text-white`}>
        <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
      </span>
      SiddhiSaathi
    </Link>
  )
}
