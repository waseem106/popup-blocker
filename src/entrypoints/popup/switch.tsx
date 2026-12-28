type Props = { label: string; hideLabel?: boolean; checked: boolean; onChange: (on: boolean) => void }

export function Switch({ label, hideLabel, checked, onChange }: Props) {
  return (
    <label className="switch">
      {!hideLabel && <span>{label}</span>}
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}
