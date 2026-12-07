import { Card } from '../../components/ui'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-10 sm:py-14">
      <Card className="fade-up">
        <h1 className="text-3xl font-extrabold text-brand-800">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </Card>
      {footer && <div className="mt-5 text-center text-base">{footer}</div>}
    </div>
  )
}
