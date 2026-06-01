import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler } from 'chart.js';
import { Pie, Line } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#9ca3af' } },
  },
  scales: {
    x: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } },
    y: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } },
  },
};

export function ThreatPieChart({ attackStats }) {
  const byType = attackStats?.byType || [];
  const labels = byType.map((t) => t._id || 'unknown');
  const data = byType.map((t) => t.count);

  const chartData = {
    labels: labels.length ? labels : ['No data'],
    datasets: [{
      data: data.length ? data : [1],
      backgroundColor: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'],
      borderWidth: 0,
    }],
  };

  return (
    <div className="card h-72">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Threat Distribution</h3>
      <div className="h-56">
        <Pie data={chartData} options={{ ...chartOptions, scales: undefined }} />
      </div>
    </div>
  );
}

export function AttackTrendChart({ attackStats }) {
  const timeline = attackStats?.timeline || [];
  const labels = timeline.map((t) => `${t._id?.date} ${t._id?.hour}:00`);
  const counts = timeline.map((t) => t.count);

  const chartData = {
    labels: labels.length ? labels : ['No data'],
    datasets: [{
      label: 'Attacks',
      data: counts.length ? counts : [0],
      borderColor: '#00d4aa',
      backgroundColor: 'rgba(0, 212, 170, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  return (
    <div className="card h-72">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Attack Trend (24h)</h3>
      <div className="h-56">
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
}
