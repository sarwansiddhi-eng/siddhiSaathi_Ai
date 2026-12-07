import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth, homeFor } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { Button, LanguageSwitcher, Logo } from '../components/ui'

const links = [
  ['/', 'pub.home', true],
  ['/about', 'pub.about'],
  ['/features', 'pub.features'],
  ['/contact', 'pub.contact'],
]

function Navbar() {
  const { t } = useLang()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])

  const linkCls = ({ isActive }) => `rounded-xl px-3 py-2 font-bold ${isActive ? 'bg-brand-100 text-brand-800' : 'text-slate-700 hover:bg-brand-50'}`

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label={t('nav.main')}>
          {links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={linkCls}>{t(label)}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <LanguageSwitcher />
          {user ? <Button to={homeFor(user.role)} size="sm">{t('pub.openApp')}</Button> : <Button to="/login" size="sm">{t('auth.login')}</Button>}
        </div>
        <button onClick={() => setOpen((o) => !o)} aria-label={t(open ? 'common.close' : 'nav.openMenu')} aria-expanded={open} className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-brand-200 md:hidden">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <div className="fade-up space-y-2 border-t border-brand-100 bg-cream px-4 pb-4 pt-2 md:hidden">
          {links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={(s) => `block ${linkCls(s)}`}>{t(label)}</NavLink>)}
          <LanguageSwitcher className="mt-2" />
          <Button to={user ? homeFor(user.role) : '/login'} className="w-full">{user ? t('pub.openApp') : t('auth.login')}</Button>
        </div>
      )}
    </header>
  )
}

function Footer() {
  const { t } = useLang()
  return (
    <footer className="mt-16 bg-brand-800 text-brand-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 text-brand-100">{t('app.tagline')}</p>
        </div>
        <div>
          <h2 className="mb-2 font-extrabold">{t('pub.explore')}</h2>
          <ul className="space-y-1">
            {links.map(([to, label]) => <li key={to}><Link to={to} className="underline-offset-4 hover:underline">{t(label)}</Link></li>)}
            <li><Link to="/login" className="underline-offset-4 hover:underline">{t('auth.login')}</Link></li>
          </ul>
        </div>
        <p className="text-sm text-brand-100">{t('pub.disclaimer')}</p>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-brand-100">© {new Date().getFullYear()} SiddhiSaathi</div>
    </footer>
  )
}

export default function PublicLayout() {
  const { t } = useLang()
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-white focus:p-3 focus:font-bold">{t('common.skip')}</a>
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  )
}
