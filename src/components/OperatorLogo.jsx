const OPERATOR_LOGOS = {
  mvola: '/operator-logos/yas.svg',
  orange: '/operator-logos/orange.png',
  airtel: '/operator-logos/airtel.svg',
}

export default function OperatorLogo({ id, size = 36 }) {
  const logo = OPERATOR_LOGOS[id]
  if (!logo) return null

  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-lg bg-white p-1"
      style={{ width: size, height: size }}
    >
      <img src={logo} alt="" className="h-full w-full object-contain" />
    </span>
  )
}
