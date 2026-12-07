import { useLang } from '../../context/LanguageContext'
import { Button, Card } from '../../components/ui'
import { featureList } from './featureList'

export default function Features() {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-extrabold text-brand-800">{t('pub.features')}</h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-700">{t('features.intro')}</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {featureList.map(({ icon: Icon, key }) => (
          <Card key={key} className="flex gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-7 w-7" aria-hidden="true" /></span>
            <div>
              <h2 className="text-xl font-extrabold">{t(`feat.${key}.title`)}</h2>
              <p className="mt-1 text-slate-700">{t(`feat.${key}.long`)}</p>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-8"><Button to="/register" size="lg">{t('home.getStarted')}</Button></div>
    </div>
  )
}
