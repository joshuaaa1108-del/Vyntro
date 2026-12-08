import { Link } from 'react-router-dom'

// A quiet dashed outline. `ghost` draws faint placeholder rows that hint at what will appear.
export default function EmptyState({ title, body, actionLabel, actionTo, ghost }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{body}</p>
      {ghost && (
        <div className="ghost-rows" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div className="ghost-row" key={i}>
              <i />
              <div className="flex-1">
                <b />
                <b />
              </div>
            </div>
          ))}
        </div>
      )}
      {actionTo && (
        <Link to={actionTo} className="btn">
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
