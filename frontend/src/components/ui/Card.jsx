export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`rounded-3xl border border-brand-100 bg-white p-5 shadow-soft sm:p-6 ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
