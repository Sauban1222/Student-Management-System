import authCampusImage from '../assets/images/auth_campus_editorial_1796310809398.jpg'
import BrandLogo from './BrandLogo.jsx'

export default function AuthShowcase({
  headline = 'Academic records, structured with clarity.',
  description = 'Manage student enrollments, department rosters, and institutional staff from one unified registry.',
}) {
  return (
    <aside className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-white lg:col-span-5 lg:flex xl:col-span-6">
      <div className="absolute inset-0 bg-zinc-950">
        <img
          src={authCampusImage}
          alt="Sunlit university library atrium with oak bookshelves and concrete arches"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, rgba(9, 9, 11, 0.58) 0%, rgba(9, 9, 11, 0.18) 45%, rgba(9, 9, 11, 0.94) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <BrandLogo inverted />
      </div>

      <div className="relative z-10 max-w-lg rounded-2xl border border-white/10 bg-zinc-950/60 p-7 backdrop-blur-md">
        <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white xl:text-[34px]">
          {headline}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-200">
          {description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4 text-xs font-medium text-zinc-300">
          <span>Student Registry</span>
          <span aria-hidden="true">·</span>
          <span>Enrollment Analytics</span>
          <span aria-hidden="true">·</span>
          <span>Role-Based Access</span>
        </div>
      </div>
    </aside>
  )
}
