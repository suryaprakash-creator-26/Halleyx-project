import { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, ChevronRight, PlayCircle, User } from 'lucide-react';
import { Link } from 'wouter';
import api from '../lib/api';

export default function MySubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMySubmissions();
  }, []);

  const fetchMySubmissions = async () => {
    try {
      const { data } = await api.get('/executions?my=true');
      setSubmissions(data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return <CheckCircle size={18} className="text-success" />;
      case 'failed': return <XCircle size={18} className="text-danger" />;
      case 'awaiting_approval': return <Clock size={18} style={{ color: 'var(--accent-primary)' }} />;
      default: return <PlayCircle size={18} style={{ color: 'var(--accent-primary)' }} />;
    }
  };

  return (
    <div className="animate-fade-in">
      <header className="page-header">
        <div>
          <h1>My Submissions</h1>
          <p>Track your submitted requests and their current validation status.</p>
        </div>
      </header>

      {loading ? (
        <p>Syncing engine status...</p>
      ) : submissions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '100px 0' }}>
          <User size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
          <h3>No submissions found</h3>
          <p>You haven't triggered any workflows yet.</p>
          <Link href="/" className="btn btn-primary" style={{ marginTop: '24px' }}>Go to Dashboard</Link>
        </div>
      ) : (
        <div className="grid-cards" style={{ gridTemplateColumns: '1fr' }}>
          {submissions.map((sub) => (
            <div key={sub.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {getStatusIcon(sub.status)}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>{sub.workflow_name}</h3>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    <span>ID: #{sub.id}</span>
                    <span>•</span>
                    <span>Submitted: {new Date(sub.created_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span style={{ color: sub.status === 'awaiting_approval' ? 'var(--accent-primary)' : 'inherit', fontWeight: sub.status === 'awaiting_approval' ? 'bold' : 'normal' }}>
                         {sub.status === 'completed' ? 'Finished' : `Currently: ${sub.current_step || 'Processing'}`}
                    </span>
                  </div>
                </div>
              </div>
              
              <Link href={`/executions/${sub.id}`}>
                <button className="btn btn-secondary">
                  View Progress <ChevronRight size={16} />
                </button>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
