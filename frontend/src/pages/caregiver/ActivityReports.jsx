import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useActivePatientId } from '../../context/PatientContext'
import useFetch from '../../hooks/useFetch'
import { activityApi } from '../../services/endpoints'
import { Alert, Async, Button, Card, EmptyState, PageHeader, RequirePatient } from '../../components/ui'
import BarChart from '../../components/BarChart'
import { formatDateTime, minutes } from '../../utils/format'

const periods = ['daily', 'weekly', 'monthly']

function Stat({ label, value }) {
  return (
    <Card className="!p-4 text-center">
      <p className="text-3xl font-extrabold text-brand-700">{value}</p>
      <p className="text-sm font-bold text-slate-700">{label}</p>
    </Card>
  )
}

function Content() {
  const { t, lang } = useLang()
  const pid = useActivePatientId()
  const [period, setPeriod] = useState('weekly')
  const [page, setPage] = useState(1)
  const summary = useFetch(() => activityApi.summary(pid, period), [pid, period])
  const history = useFetch(() => activityApi.history(pid, { page, limit: 10 }), [pid, page])
  const s = summary.data?.summary

  return (
    <>
      <PageHeader icon={BarChart3} title={t('nav.reports')} subtitle={t('rep.subtitle')} />
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label={t('rep.period')}>
        {periods.map((p) => (
          <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p} className={`min-h-11 rounded-full px-5 font-bold ${period === p ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>{t(`rep.${p}`)}</button>
        ))}
      </div>
      <Async loading={summary.loading} error={summary.error} onRetry={summary.reload}>
        {s && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Stat label={t('rep.games')} value={s.gamesPlayed} />
              <Stat label={t('rep.attempted')} value={s.totalQuestionsAttempted} />
              <Stat label={t('rep.correct')} value={s.totalCorrectAnswers} />
              <Stat label={t('rep.accuracy')} value={`${s.accuracyPercent}%`} />
              <Stat label={t('rep.avgScore')} value={s.averageScore} />
              <Stat label={t('rep.bestScore')} value={s.bestScore} />
              <Stat label={t('rep.time')} value={t('rep.minutes', { n: minutes(s.totalDurationSeconds) })} />
            </div>
            {s.daily.length > 0 && (
              <div className="grid gap-5 lg:grid-cols-2">
                <Card><BarChart rows={s.daily} valueKey="gamesPlayed" label={t('rep.gamesPerDay')} /></Card>
                <Card><BarChart rows={s.daily.map((d) => ({ ...d, accuracy: d.questionsAttempted ? Math.round((d.correctAnswers / d.questionsAttempted) * 100) : 0 }))} valueKey="accuracy" label={t('rep.accuracyPerDay')} /></Card>
              </div>
            )}
            {s.gamesPlayed === 0 && <EmptyState icon={BarChart3} title={t('rep.empty')} text={t('rep.emptyText')} />}
          </div>
        )}
      </Async>

      <Card className="mt-6">
        <h2 className="mb-3 text-xl font-extrabold">{t('rep.recent')}</h2>
        <Async loading={history.loading} error={history.error} onRetry={history.reload}>
          {(history.data?.activities || []).length === 0 ? <p className="text-slate-600">{t('rep.noRecent')}</p> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-left">
                  <caption className="sr-only">{t('rep.recent')}</caption>
                  <thead><tr className="border-b-2 border-brand-100"><th className="py-2 pr-3">{t('rep.when')}</th><th className="py-2 pr-3">{t('rep.attempted')}</th><th className="py-2 pr-3">{t('rep.correct')}</th><th className="py-2 pr-3">{t('rep.score')}</th><th className="py-2">{t('rep.time')}</th></tr></thead>
                  <tbody>
                    {history.data.activities.map((a) => (
                      <tr key={a.sessionId} className="border-b border-brand-50">
                        <td className="py-2 pr-3">{formatDateTime(a.completedAt || a.createdAt, lang)}</td>
                        <td className="py-2 pr-3">{a.questionsAttempted}/{a.totalQuestions}</td>
                        <td className="py-2 pr-3">{a.correctAnswers}</td>
                        <td className="py-2 pr-3">{a.score}</td>
                        <td className="py-2">{t('rep.minutes', { n: minutes(a.duration) })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {history.data.pages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('common.prev')}</Button>
                  <span className="font-bold">{page} / {history.data.pages}</span>
                  <Button size="sm" variant="secondary" disabled={page >= history.data.pages} onClick={() => setPage(page + 1)}>{t('common.next')}</Button>
                </div>
              )}
            </>
          )}
        </Async>
      </Card>
      <Alert tone="info" className="mt-6">{t('rep.note')}</Alert>
    </>
  )
}

export default function ActivityReports() {
  return <RequirePatient><Content /></RequirePatient>
}
