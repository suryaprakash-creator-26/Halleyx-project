import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Play, PenTool, Trash2, ArrowRight, Plus, List, Activity, User } from 'lucide-react';
import api from '../lib/api';

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [user] = useState(JSON.parse(localStorage.getItem('user')));
  const [workflows, setWorkflows] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wfRes, execRes] = await Promise.all([
        api.get('/workflows'),
        api.get('/executions')
      ]);
      setWorkflows(wfRes.data.data);
      setExecutions(execRes.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const deleteWorkflow = async (id) => {
    if(!confirm('Delete this workflow entirely?')) return;
    await api.delete(`/workflows/${id}`);
    fetchData();
  };

  if (loading) return <div className="animate-fade-in"><p>Loading dashboard...</p></div>;

  const isAdmin = user.role === 'ADMIN';
  const isEmployee = user.role === 'EMPLOYEE';

  return (
    <div className="animate-fade-in">
      <header className="page-header">
        <div>
          <h1>{user.role} Dashboard</h1>
          <p>{isAdmin ? 'System-wide workflow management' : 'Track your active requests and approvals'}</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setLocation('/create')}>
            <Plus size={16} /> New Workflow
          </button>
        )}
      </header>

      {/* STATS ROW */}
      <div className="grid-cards" style={{ marginBottom: '40px', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="card" style={{ padding: '20px' }}>
          <p className="input-label">Total Workflows</p>
          <h2 style={{ margin: 0 }}>{workflows.length}</h2>
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <p className="input-label">Active Executions</p>
          <h2 style={{ margin: 0 }}>{executions.filter(e => ['in_progress', 'awaiting_approval'].includes(e.status?.toLowerCase())).length}</h2>
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <p className="input-label">Completed</p>
          <h2 style={{ margin: 0 }}>{executions.filter(e => e.status?.toLowerCase() === 'completed').length}</h2>
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <p className="input-label">System Health</p>
          <h2 style={{ margin: 0, color: 'var(--success)' }}>100%</h2>
        </div>
      </div>

      {isAdmin ? (
        <>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><List size={22} className="gradient-text"/> Workflow Definitions</h2>
          <div className="grid-cards">
            {workflows.map(wf => (
              <div key={wf.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <h3>{wf.name}</h3>
                  <span className={`badge ${wf.is_active ? 'badge-success' : 'badge-neutral'}`}>
                    v{wf.version} • {wf.is_active ? 'ACTIVE' : 'DRAFT'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setLocation(`/workflows/${wf.id}/execute`)}>
                    <Play size={16} /> Run
                  </button>
                  <button className="btn btn-secondary btn-icon" onClick={() => setLocation(`/workflows/${wf.id}/edit`)}><PenTool size={16} /></button>
                  <button className="btn btn-danger btn-icon" onClick={() => deleteWorkflow(wf.id)}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Activity size={22} className="gradient-text"/> Your Submissions & Tasks</h2>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontSize: '13px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '16px' }}>ID</th>
                  <th style={{ padding: '16px' }}>Workflow</th>
                  <th style={{ padding: '16px' }}>Current Step</th>
                  <th style={{ padding: '16px' }}>Status</th>
                  <th style={{ padding: '16px' }}>Date</th>
                  <th style={{ padding: '16px' }}></th>
                </tr>
              </thead>
              <tbody>
                {executions.map(ex => (
                  <tr key={ex.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px' }}>#{ex.id}</td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ fontWeight: '600' }}>{ex.workflow?.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>v{ex.workflow_version}</div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className="badge badge-primary">{ex.current_step?.name || 'Finished'}</span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className={`badge ${ex.status?.toLowerCase() === 'completed' ? 'badge-success' : (['in_progress', 'awaiting_approval'].includes(ex.status?.toLowerCase()) ? 'badge-primary' : 'badge-danger')}`}>
                        {ex.status?.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {new Date(ex.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <button className="btn btn-secondary" onClick={() => setLocation(`/executions/${ex.id}`)}>
                        Traces <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {isEmployee && (
            <div style={{ marginTop: '32px' }}>
               <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Play size={20} className="text-primary" /> Start New Request
               </h3>
               <div className="grid-cards">
                  {workflows.filter(wf => wf.is_active && (wf.start_step?.assignee_role === user.role || user.role === 'ADMIN')).map(wf => (
                    <div key={wf.id} className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => setLocation(`/workflows/${wf.id}/execute`)}>
                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <h3 style={{ margin: 0 }}>{wf.name}</h3>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,107,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                             <ArrowRight size={16} className="text-danger" />
                          </div>
                       </div>
                       <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Initial form submission for {wf.name} validation chain.</p>
                       <div style={{ marginTop: '16px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent-primary)' }}>
                          Click to begin
                       </div>
                    </div>
                  ))}
               </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
