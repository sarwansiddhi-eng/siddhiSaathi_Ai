import { ArrowRight, Heart, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { Button, Card } from '../../components/ui'
import { featureList } from './featureList'

function HeroArt() {
  return (
    <svg viewBox="0 0 400 340" className="mx-auto w-full max-w-md" role="img" aria-label="">
      <circle cx="200" cy="170" r="150" fill="#d5f2ee" />
      <circle cx="320" cy="70" r="46" fill="#ede9fe" />
      <circle cx="70" cy="270" r="34" fill="#dcfce7" />
      <rect x="110" y="105" width="180" height="130" rx="24" fill="#fff" stroke="#aae4dd" strokeWidth="4" />
      <circle cx="165" cy="150" r="22" fill="#c4b5fd" />
      <rect x="198" y="136" width="70" height="10" rx="5" fill="#aae4dd" />
      <rect x="198" y="156" width="52" height="10" rx="5" fill="#d5f2ee" />
      <rect x="132" y="188" width="136" height="10" rx="5" fill="#d5f2ee" />
      <path d="M200 300c-30-22-46-38-46-58a22 22 0 0 1 46-6 22 22 0 0 1 46 6c0 20-16 36-46 58z" fill="#146361" />
    </svg>
  )
}

export default function Home() {
  const { t } = useLang()
  const steps = ['1', '2', '3']
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-extrabold text-violet-900">
              <Heart className="h-4 w-4" aria-hidden="true" /> {t('app.tagline')}
            </p>
            <h1 className="text-4xl font-extrabold leading-tight text-brand-800 sm:text-5xl">{t('home.heroTitle')}</h1>
            <p className="mt-4 max-w-xl text-lg text-slate-700">{t('home.heroText')}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button to="/register" size="lg">{t('home.getStarted')} <ArrowRight className="h-5 w-5" aria-hidden="true" /></Button>
              <Button to="/login" variant="secondary" size="lg">{t('auth.login')}</Button>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="feat">
        <h2 id="feat" className="text-center text-3xl font-extrabold">{t('home.featuresTitle')}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featureList.map(({ icon: Icon, key }) => (
            <Card key={key}>
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-6 w-6" aria-hidden="true" /></span>
              <h3 className="text-lg font-extrabold">{t(`feat.${key}.title`)}</h3>
              <p className="mt-1 text-slate-600">{t(`feat.${key}.text`)}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-white py-14" aria-labelledby="how">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 id="how" className="text-center text-3xl font-extrabold">{t('home.howTitle')}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((n) => (
              <li key={n} className="rounded-3xl bg-cream p-6">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-700 text-lg font-extrabold text-white">{n}</span>
                <h3 className="text-xl font-extrabold">{t(`home.step${n}.title`)}</h3>
                <p className="mt-1 text-slate-600">{t(`home.step${n}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 md:grid-cols-2" aria-label={t('home.benefitsTitle')}>
        {['patient', 'caregiver'].map((who) => (
          <Card key={who} className={who === 'patient' ? 'bg-brand-50' : 'bg-violet-50'}>
            <h3 className="text-2xl font-extrabold">{t(`home.${who}Benefits`)}</h3>
            <ul className="mt-3 space-y-2 text-lg">
              {[1, 2, 3].map((i) => <li key={i} className="flex gap-2"><UserCheck className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />{t(`home.${who}Benefit${i}`)}</li>)}
            </ul>
          </Card>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6" aria-labelledby="trust">
        <div className="rounded-3xl bg-brand-800 p-8 text-white sm:p-10">
          <h2 id="trust" className="flex items-center gap-3 text-3xl font-extrabold"><ShieldCheck className="h-8 w-8" aria-hidden="true" /> {t('home.trustTitle')}</h2>
          <ul className="mt-5 grid gap-3 text-lg md:grid-cols-3">
            {[1, 2, 3].map((i) => <li key={i} className="flex gap-2 rounded-2xl bg-white/10 p-4"><Lock className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />{t(`home.trust${i}`)}</li>)}
          </ul>
          <p className="mt-5 text-brand-100">{t('pub.disclaimer')}</p>
        </div>
      </section>
    </>
  )
}
