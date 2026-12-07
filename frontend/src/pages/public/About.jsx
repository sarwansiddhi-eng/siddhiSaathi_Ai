import { useLang } from '../../context/LanguageContext'
import { Button, Card } from '../../components/ui'

export default function About() {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-extrabold text-brand-800">{t('about.title')}</h1>
      <p className="mt-4 text-lg text-slate-700">{t('about.intro')}</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card><h2 className="text-xl font-extrabold">{t('about.missionTitle')}</h2><p className="mt-2 text-slate-700">{t('about.mission')}</p></Card>
        <Card><h2 className="text-xl font-extrabold">{t('about.notTitle')}</h2><p className="mt-2 text-slate-700">{t('about.not')}</p></Card>
      </div>
      <Card className="mt-5"><h2 className="text-xl font-extrabold">{t('about.honestTitle')}</h2><p className="mt-2 text-slate-700">{t('about.honest')}</p></Card>
      <div className="mt-8"><Button to="/register" size="lg">{t('home.getStarted')}</Button></div>
    </div>
  )
}
