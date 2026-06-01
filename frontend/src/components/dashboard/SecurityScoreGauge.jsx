export default function SecurityScoreGauge({ score = 0, riskLevel = 'low' }) {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;

  const riskColors = {
    low: '#22c55e',
    medium: '#eab308',
    high: '#f97316',
    critical: '#ef4444',
  };

  const color = riskColors[riskLevel] || riskColors.low;

  return (
    <div className="card flex flex-col items-center">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Overall Security Score</h3>
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="#1f2937" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold" style={{ color }}>{score}</span>
          <span className={`text-xs uppercase font-medium risk-${riskLevel}`}>{riskLevel}</span>
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2 text-center">0-30 Low · 31-60 Medium · 61-80 High · 81-100 Critical</p>
    </div>
  );
}
