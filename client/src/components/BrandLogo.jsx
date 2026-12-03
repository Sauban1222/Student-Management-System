import { Link } from 'react-router-dom'

export function BrandMark({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="#09090B" />
      <path
        d="M9.5 11.5C9.5 10.6716 10.1716 10 11 10H16.2C17.1941 10 18 10.8059 18 11.8V26C17.2 25.1 15.9 24.5 14.5 24.5H11C10.1716 24.5 9.5 23.8284 9.5 23V11.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M26.5 11.5C26.5 10.6716 25.8284 10 25 10H19.8C18.8059 10 18 10.8059 18 11.8V26C18.8 25.1 20.1 24.5 21.5 24.5H25C25.8284 24.5 26.5 23.8284 26.5 23V11.5Z"
        fill="#2563EB"
      />
      <circle cx="22.5" cy="15.5" r="1.6" fill="#FFFFFF" />
    </svg>
  )
}

export default function BrandLogo({ to = '/', inverted = false, onClick, className = '' }) {
  const content = (
    <>
      <BrandMark size={34} />
      <span className={`font-display text-xl font-bold tracking-tight whitespace-nowrap ${inverted ? 'text-white' : 'text-zinc-950'}`}>
        Edu<span className={inverted ? 'text-blue-400' : 'text-blue-600'}>Manage</span>
      </span>
    </>
  )

  if (to) {
    return (
      <Link to={to} onClick={onClick} className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
        {content}
      </Link>
    )
  }

  return <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>{content}</span>
}
