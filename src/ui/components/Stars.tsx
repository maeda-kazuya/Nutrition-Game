type Props = { stars: number; size?: 'small' | 'large' }

export function Stars({ stars, size = 'small' }: Props) {
  return (
    <span className={`stars stars-${size}`} role="img" aria-label={`★${stars}つ（3つ中）`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= stars ? 'star on' : 'star'} aria-hidden="true">
          {i <= stars ? '★' : '☆'}
        </span>
      ))}
    </span>
  )
}
