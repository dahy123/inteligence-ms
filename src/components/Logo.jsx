export default function Logo({ size = 32, className = '' }) {
  return (
    <img
      src="/logo.png"
      alt="Smart Capital"
      width={size}
      height={size}
      className={`shrink-0 rounded-[22%] bg-black object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
