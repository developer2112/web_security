import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [generating, setGenerating] = useState(null);

  const fetchReports = () => {
    api.get('/reports').then(({ data }) => setReports(data.data || []));
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const generate = async (type) => {
    setGenerating(type);
    try {
      await api.post(`/reports/generate/${type}`);
      fetchReports();
    } finally {
      setGenerating(null);
    }
  };

  const exportReport = (id, format) => {
    window.open(`/api/reports/${id}/export/${format}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Security Reports</h1>
        <div className="flex gap-2">
          {['daily', 'weekly', 'monthly'].map((type) => (
            <button
              key={type}
              onClick={() => generate(type)}
              disabled={generating}
              className="btn-primary capitalize"
            >
              {generating === type ? 'Generating...' : type}
            </button>
          ))}
        </div>
      </header>
      <div className="grid gap-4">
        {reports.map((report) => (
          <div key={report._id} className="card flex justify-between items-center">
            <div>
              <h3 className="font-medium">{report.title}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Score: {report.securityScore} · Risk: {report.riskLevel} · Threats: {report.threatSummary?.total}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => exportReport(report._id, 'csv')} className="btn-secondary text-sm">CSV</button>
              <button onClick={() => exportReport(report._id, 'pdf')} className="btn-secondary text-sm">PDF</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
