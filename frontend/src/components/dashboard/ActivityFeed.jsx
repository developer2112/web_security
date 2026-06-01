export default function ActivityFeed({ events = [] }) {
  return (
    <div className="card max-h-80 overflow-y-auto">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Activity Feed</h3>
      <div className="space-y-3">
        {events.length === 0 ? (
          <p className="text-gray-500 text-sm">No recent activity</p>
        ) : (
          events.slice(0, 15).map((event, i) => (
            <div key={event._id || i} className="flex gap-3 text-sm border-b border-cyber-border/50 pb-3 last:border-0">
              <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${event.blocked ? 'bg-red-500' : 'bg-cyber-accent'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-gray-300 truncate">{event.message || event.attackType || 'Security event'}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {event.ipAddress && `${event.ipAddress} · `}
                  {new Date(event.timestamp || event.createdAt).toLocaleString()}
                </p>
              </div>
              {event.severity && (
                <span className={`text-xs capitalize risk-${event.severity}`}>{event.severity}</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
