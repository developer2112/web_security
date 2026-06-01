export default function EventTimeline({ events = [] }) {
  return (
    <div className="card">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Security Event Timeline</h3>
      <div className="relative pl-6 border-l border-cyber-border space-y-4 max-h-64 overflow-y-auto">
        {events.length === 0 ? (
          <p className="text-gray-500 text-sm">No events in timeline</p>
        ) : (
          events.slice(0, 10).map((event, i) => (
            <div key={event._id || i} className="relative">
              <div className={`absolute -left-[25px] w-3 h-3 rounded-full border-2 border-cyber-card ${
                event.severity === 'critical' ? 'bg-red-500' :
                event.severity === 'high' ? 'bg-orange-500' :
                event.severity === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
              }`} />
              <p className="text-sm font-medium">{event.attackType || event.message}</p>
              <p className="text-xs text-gray-500">
                {new Date(event.timestamp).toLocaleString()} · {event.status}
                {event.blocked && ' · Blocked'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
