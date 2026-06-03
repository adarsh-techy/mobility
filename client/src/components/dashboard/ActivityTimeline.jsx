const ICON = { order: '📋', vehicle: '🚗', user: '👤', payment: '💰' }

export default function ActivityTimeline({ activities }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="font-semibold text-gray-700 mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.map((a, i) => (
          <div key={i} className="flex gap-3">
            <div className="text-xl shrink-0">{ICON[a.type] || '📌'}</div>
            <div>
              <p className="text-sm text-gray-700">{a.description}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(a.created_at).toLocaleString([], {
                  month: 'short', day: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
