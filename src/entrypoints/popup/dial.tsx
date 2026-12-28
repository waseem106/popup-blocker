const TICKS = 48

type Props = { count: number; active: boolean; word: string }

// One tick lights up for each popup blocked on this page.
export function Dial({ count, active, word }: Props) {
  const showCount = count > 0
  return (
    <div className="dial">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {Array.from({ length: TICKS }, (_, i) => (
          <line
            key={i}
            className={active && i < count ? "tick lit" : "tick"}
            style={{ transitionDelay: `${Math.min(i, count) * 18}ms`, animationDelay: `${i * 18}ms` }}
            x1="100" y1="8" x2="100" y2="22"
            transform={`rotate(${(i * 360) / TICKS} 100 100)`}
          />
        ))}
        <circle className="face" cx="100" cy="100" r="76" />
      </svg>
      <div className="reading">
        <strong className={showCount ? "" : "word"}>{showCount ? count.toLocaleString() : word}</strong>
        {(showCount || active) && <span>{showCount ? (count === 1 ? "popup blocked" : "popups blocked") : "None blocked yet"}</span>}
      </div>
    </div>
  )
}
