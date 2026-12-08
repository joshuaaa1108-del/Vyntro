// The Vyntro brand, as images. Each comes in a light-theme and a dark-theme version;
// CSS (.brand-light / .brand-dark in base.css) shows the one that matches the current theme.
const base = import.meta.env.BASE_URL
const SIZES = { icon: [520, 364], wordmark: [800, 106] }

function Brand({ part, height, className = '' }) {
  const [w, h] = SIZES[part]
  const width = Math.round((height * w) / h)
  return (
    <>
      {['light', 'dark'].map((mode) => (
        <img
          key={mode}
          className={`brand-${mode} ${className}`}
          src={`${base}brand/vyntro-${part}-${mode}.png`}
          width={width}
          height={height}
          alt=""
          aria-hidden="true"
          draggable="false"
        />
      ))}
    </>
  )
}

export const LogoIcon = ({ height = 28 }) => <Brand part="icon" height={height} />
export const Wordmark = ({ height = 14 }) => <Brand part="wordmark" height={height} />

/** Icon and wordmark side by side, for headers. */
export default function Logo({ height = 28 }) {
  return (
    <span className="lockup" role="img" aria-label="Vyntro">
      <LogoIcon height={height} />
      <Wordmark height={Math.round(height * 0.5)} />
    </span>
  )
}
