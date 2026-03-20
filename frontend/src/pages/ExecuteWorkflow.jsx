import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { PlayCircle, ArrowLeft, Activity, CheckCircle, XCircle, Clock, ChevronRight } from 'lucide-react';
import api from '../lib/api';

export default function ExecuteWorkflow() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute('/workflows/:id/execute');
  const [workflow, setWorkflow] = useState(null);
  const [formData, setFormData] = useState({});
  const [execution, setExecution] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchWorkflow();
  }, [params?.id]);

  useEffect(() => {
    let interval = null;
    if (execution && !['completed', 'failed', 'cancelled'].includes(execution.status?.toLowerCase())) {
      interval = setInterval(fetchExecutionStatus, 2000);
    }
    return () => clearInterval(interval);
  }, [execution]);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchWorkflow = async () => {
    try {
      if (!params?.id) return;
      const { data } = await api.get(`/workflows/${params.id}`);
      setWorkflow(data.data);
      // Initialize form with defaults for visible fields
      if (data.data.input_schema) {
        const initial = {};
        Object.entries(data.data.input_schema).forEach(([key, field]) => {
          const fieldConfig = typeof field === 'string' ? { type: field } : field;
          const isVisible = fieldConfig.visible_to ? fieldConfig.visible_to.includes(user.role) : true;
          const isEnabled = fieldConfig.enabled !== false;
          
          if (isVisible && isEnabled) {
            initial[key] = fieldConfig.type === 'boolean' ? false : (fieldConfig.type === 'number' ? 0 : '');
          }
        });
        setFormData(initial);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchExecutionStatus = async () => {
    try {
      const { data } = await api.get(`/executions/${execution.id}`);
      setExecution(data.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? parseFloat(value) : value)
    }));
  };

  const handleExecute = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (!params?.id) return;
      const { data } = await api.post(`/workflows/${params.id}/execute`, {
        data: formData
      });
      setExecution(data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Execution failed');
    } finally {
      setLoading(false);
    }
  };

  const submitAction = async (actionType, data = {}) => {
    try {
      const payload = actionType === 'APPROVE' ? { status: 'APPROVED' } : { status: 'REJECTED' };
      const { data: updated } = await api.post(`/executions/${execution.id}/submit-action`, {
        data: { ...payload, ...data }
      });
      setExecution(updated.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Action submission failed');
    }
  };

  if (!workflow) return <div className="animate-fade-in"><p>Loading execution runner...</p></div>;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '40px' }}>
      <button 
        className="btn btn-secondary" 
        style={{ marginBottom: '24px' }}
        onClick={() => setLocation('/')}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {!execution ? (
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlayCircle size={28} className="gradient-text" /> 
            Start Engine: {workflow.name}
          </h2>
          <p style={{ marginBottom: '24px', color: 'var(--text-secondary)' }}>Input the required data context to trigger the automation sequence.</p>

          {error && <div className="badge badge-danger" style={{ marginBottom: '16px', padding: '12px', width: '100%' }}>{error}</div>}

          <form onSubmit={handleExecute}>
            {workflow.input_schema && Object.entries(workflow.input_schema).map(([key, field]) => {
              const fieldConfig = typeof field === 'string' ? { type: field } : field;
              const isVisible = fieldConfig.visible_to ? fieldConfig.visible_to.includes(user.role) : true;
              const isEnabled = fieldConfig.enabled !== false;

              if (!isVisible || !isEnabled) return null;

              return (
                <div key={key} className="input-group">
                  <label className="input-label" style={{ textTransform: 'capitalize' }}>
                    {key.replace(/_/g, ' ')} {fieldConfig.required && <span style={{color: 'var(--danger)'}}>*</span>}
                  </label>
                  
                  {fieldConfig.type === 'select' ? (
                    <select 
                      className="input"
                      name={key}
                      value={formData[key] || ''}
                      onChange={handleInputChange}
                      required={fieldConfig.required}
                    >
                      <option value="">Select {key}...</option>
                      {(fieldConfig.options || []).map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : fieldConfig.type === 'boolean' ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input 
                        type="checkbox"
                        name={key}
                        checked={formData[key] || false}
                        onChange={handleInputChange}
                        style={{ width: '20px', height: '20px' }}
                      />
                      <span style={{ fontSize: '14px' }}>{key}</span>
                    </div>
                  ) : (
                    <input 
                      className="input"
                      name={key}
                      type={fieldConfig.type === 'number' ? 'number' : (fieldConfig.type === 'date' ? 'date' : 'text')}
                      value={formData[key] || ''}
                      onChange={handleInputChange}
                      placeholder={`Enter ${key}...`}
                      required={fieldConfig.required}
                    />
                  )}
                </div>
              );
            })}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', marginTop: '16px' }} disabled={loading}>
              <PlayCircle size={20} /> {loading ? 'Initializing Engine...' : 'Initialize Logic Cluster'}
            </button>
          </form>
        </div>
      ) : (
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <header className="page-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Activity size={32} className="gradient-text" />
                <h1 style={{ margin: 0 }}>Live Execution Trace</h1>
              </div>
              <p style={{ marginTop: '8px', color: 'var(--text-muted)' }}>ID: #{execution.id} • Running version {execution.workflow_version}</p>
            </div>
            <div className={`badge ${execution.status === 'completed' ? 'badge-success' : (execution.status === 'failed' ? 'badge-danger' : 'badge-primary')}`}>
              {execution.status?.toUpperCase()}
            </div>
          </header>

          <div className="grid-cards" style={{ gridTemplateColumns: '1fr 350px' }}>
             {/* PROGRESS LIST */}
             <div className="card" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '32px' }}>Engine Step Tracker</h3>
                <div style={{ position: 'relative' }}>
                   {workflow.steps.map((step, idx) => {
                     const isCurrent = execution.current_step_id === step.id;
                     const isDone = workflow.steps.findIndex(s => s.id === execution.current_step_id) > idx || execution.status === 'completed';
                     
                     return (
                        <div key={step.id} style={{ display: 'flex', gap: '20px', marginBottom: '32px', opacity: isDone || isCurrent ? 1 : 0.4 }}>
                           <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '32px' }}>
                              <div style={{ 
                                width: '32px', height: '32px', borderRadius: '50%', background: isDone ? 'var(--success)' : (isCurrent ? 'var(--accent-primary)' : 'var(--bg-secondary)'),
                                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1
                              }}>
                                 {isDone ? <CheckCircle size={18} /> : (isCurrent ? <Clock size={18} className="animate-spin" /> : <div style={{width:8, height:8, borderRadius: '50%', background: 'white'}}></div>)}
                              </div>
                              {idx < workflow.steps.length - 1 && (
                                <div style={{ width: '2px', height: '32px', background: isDone ? 'var(--success)' : 'var(--border-color)', margin: '4px 0 -36px 0' }}></div>
                              )}
                           </div>
                           <div style={{ flex: 1 }}>
                              <h4 style={{ margin: 0 }}>{step.name}</h4>
                              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>Type: {step.step_type.toUpperCase()}</p>
                              {isCurrent && execution.status === 'awaiting_approval' && (
                                <div className="card" style={{ marginTop: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--accent-primary)' }}>
                                   <p style={{ fontSize: '14px', marginBottom: '16px' }}><strong>Manual Decision Required:</strong> This step requires human intervention to proceed.</p>
                                   <div style={{ display: 'flex', gap: '12px' }}>
                                      <button className="btn btn-primary" style={{ background: 'var(--success)' }} onClick={() => submitAction('APPROVE')}>
                                        Approve
                                      </button>
                                      <button className="btn btn-danger" onClick={() => submitAction('REJECT')}>
                                        Reject
                                      </button>
                                   </div>
                                </div>
                              )}
                           </div>
                        </div>
                     );
                   })}
                </div>
             </div>

             {/* SIDEBAR LOGS */}
             <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div className="card">
                   <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Input Data</h3>
                   <div style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: '8px', fontSize: '13px', fontFamily: 'monospace' }}>
                      {JSON.stringify(execution.data, null, 2)}
                   </div>
                </div>

                <div className="card">
                   <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Trace Logs</h3>
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {execution.logs.map((log, i) => (
                        <div key={i} style={{ fontSize: '13px', padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', borderLeft: '2px solid var(--accent-primary)' }}>
                           <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{new Date(log.timestamp).toLocaleTimeString()}</div>
                           <div style={{ margin: '4px 0' }}>{log.status}</div>
                           <div style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>Step: {log.step?.name || 'N/A'}</div>
                        </div>
                      ))}
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}
      
      <style>{`
        .animate-spin {
          animation: spin 3s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
