import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Menu, Phone, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { PatientProvider } from '../context/PatientContext'
import useFetch from '../hooks/useFetch'
import { emergencyApi } from '../services/endpoints'
import { Logo, LanguageSwitcher, ErrorBoundary } from '../components/ui'
import { caregiverNav, patientNav } from './navConfig'
import { initials } from '../utils/format'

function NavItem({ item, badge, onClick, bottom = false }) {
  const { t } = useLang()
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        bottom
          ? `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs font-bold ${isActive ? 'text-brand-700' : 'text-slate-600'}`
          : `relative flex min-h-12 items-center gap-3 rounded-2xl px-4 text-base font-bold transition-colors ${isActive ? 'bg-brand-700 text-white' : 'text-slate-700 hover:bg-brand-50'}`
      }
    >
      <Icon className={bottom ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden="true" />
      <span className={bottom ? 'max-w-full truncate' : ''}>{t(item.label)}</span>
      {badge > 0 && (
        <span className={`rounded-full bg-red-700 px-2 text-xs font-extrabold text-white ${bottom ? 'absolute right-2 top-1' : 'ml-auto'}`} aria-label={`${badge} ${t('nav.pending')}`}>{badge}</span>
      )}
    </NavLink>
  )
}

function Shell({ role, nav, pendingAlerts }) {
  const { user, logout } = useAuth()
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const isPatient = role === 'patient'

  useEffect(() => setOpen(false), [pathname])

  const badgeFor = (item) => (item.alertBadge ? pendingAlerts : 0)

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-white focus:p-3 focus:font-bold">{t('common.skip')}</a>

      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-brand-100 bg-white p-5 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Logo to={isPatient ? '/patient' : '/caregiver'} />
        <nav className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto" aria-label={t('nav.main')}>
          {nav.map((item) => <NavItem key={item.to} item={item} badge={badgeFor(item)} />)}
        </nav>
        <div className="mt-4 space-y-3 border-t border-brand-100 pt-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 font-extrabold text-violet-800" aria-hidden="true">{initials(user?.name)}</span>
            <div className="min-w-0">
              <p className="truncate font-bold">{user?.name}</p>
              <p className="text-sm text-slate-600">{t(isPatient ? 'role.patient' : 'role.caregiver')}</p>
            </div>
          </div>
          <LanguageSwitcher />
          <button onClick={logout} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 font-bold text-slate-700 hover:bg-red-50 hover:text-red-800">
            <LogOut className="h-5 w-5" aria-hidden="true" /> {t('nav.logout')}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile / tablet top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-brand-100 bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
          <Logo to={isPatient ? '/patient' : '/caregiver'} />
          <div className="flex items-center gap-2">
            {isPatient && (
              <NavLink to="/patient/emergency" className="flex min-h-11 items-center gap-1.5 rounded-2xl bg-red-700 px-3 text-sm font-extrabold text-white">
                <Phone className="h-4 w-4" aria-hidden="true" /> {t('nav.help')}
              </NavLink>
            )}
            <button onClick={() => setOpen(true)} aria-label={t('nav.openMenu')} aria-expanded={open} className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-brand-200">
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Drawer */}
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('nav.main')}>
            <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
            <div className="fade-up absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-lg font-extrabold">{user?.name}</span>
                <button onClick={() => setOpen(false)} aria-label={t('common.close')} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-brand-50"><X className="h-6 w-6" /></button>
              </div>
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
                {nav.map((item) => <NavItem key={item.to} item={item} badge={badgeFor(item)} onClick={() => setOpen(false)} />)}
              </nav>
              <div className="space-y-3 border-t border-brand-100 pt-4">
                <LanguageSwitcher />
                <button onClick={logout} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 font-bold text-slate-700 hover:bg-red-50"><LogOut className="h-5 w-5" aria-hidden="true" /> {t('nav.logout')}</button>
              </div>
            </div>
          </div>
        )}

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">
          <ErrorBoundary><Outlet /></ErrorBoundary>
        </main>

        {/* Mobile bottom navigation */}
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-brand-100 bg-white lg:hidden" aria-label={t('nav.quick')}>
          {nav.filter((i) => i.primary).map((item) => <NavItem key={item.to} item={item} badge={badgeFor(item)} bottom />)}
        </nav>
      </div>
    </div>
  )
}

function CaregiverShell() {
  // Poll for pending emergency alerts so the badge stays current.
  const { data, reload } = useFetch(() => emergencyApi.list({ status: 'pending', limit: 1 }), [])
  useEffect(() => {
    const id = setInterval(reload, 30000)
    return () => clearInterval(id)
  }, [reload])
  return <Shell role="caregiver" nav={caregiverNav} pendingAlerts={data?.pendingCount || 0} />
}

export function CaregiverLayout() {
  return (
    <PatientProvider>
      <CaregiverShell />
    </PatientProvider>
  )
}

export function PatientLayout() {
  return <Shell role="patient" nav={patientNav} pendingAlerts={0} />
}
