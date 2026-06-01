import { useEffect, useState } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import SecurityScoreGauge from '../components/dashboard/SecurityScoreGauge';
import MetricCards from '../components/dashboard/MetricCards';
import { ThreatPieChart, AttackTrendChart } from '../components/dashboard/ThreatCharts';
import RealTimeAlerts from '../components/dashboard/RealTimeAlerts';
import Recommendations from '../components/dashboard/Recommendations';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import EventTimeline from '../components/dashboard/EventTimeline';

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [activity, setActivity] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [overviewRes, activityRes, timelineRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/dashboard/activity-feed'),
        api.get('/dashboard/timeline?hours=24'),
      ]);
      setOverview(overviewRes.data.data);
      setActivity(activityRes.data.data);
      setTimeline(timelineRes.data.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);

    const socket = getSocket();
    const onScoreUpdate = (data) => {
      setOverview((prev) => prev ? {
        ...prev,
        securityScore: data.overallScore,
        riskLevel: data.riskLevel,
        metrics: { ...prev.metrics, ...data.metrics },
      } : prev);
    };
    socket?.on('security:score-update', onScoreUpdate);

    return () => {
      clearInterval(interval);
      socket?.off('security:score-update', onScoreUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-10 h-10 border-2 border-cyber-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">Security Dashboard</h1>
        <p className="text-gray-500 mt-1">Real-time web application security monitoring</p>
      </header>

      <MetricCards data={overview?.metrics} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SecurityScoreGauge score={overview?.securityScore ?? 0} riskLevel={overview?.riskLevel ?? 'low'} />
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <ThreatPieChart attackStats={overview?.attackStats} />
          <AttackTrendChart attackStats={overview?.attackStats} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RealTimeAlerts initialAlerts={overview?.recentAlerts} />
        <Recommendations items={overview?.recommendations} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityFeed events={activity} />
        <EventTimeline events={timeline} />
      </div>

      {overview?.breakdown && (
        <div className="card">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Risk Score Breakdown</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(overview.breakdown).map(([key, value]) => (
              <div key={key} className="text-center p-4 rounded-lg bg-cyber-bg">
                <p className="text-2xl font-bold text-cyber-accent">{value}</p>
                <p className="text-xs text-gray-500 capitalize mt-1">{key.replace(/([A-Z])/g, ' $1')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
