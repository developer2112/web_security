export default function Recommendations({ items = [] }) {
  return (
    <div className="card">
      <h3 className="text-sm font-medium text-gray-400 mb-4">AI Security Recommendations</h3>
      <ul className="space-y-3">
        {items.length === 0 ? (
          <li className="text-gray-500 text-sm">No recommendations at this time.</li>
        ) : (
          items.map((rec, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="text-cyber-accent shrink-0">→</span>
              <span className="text-gray-300">{rec}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
