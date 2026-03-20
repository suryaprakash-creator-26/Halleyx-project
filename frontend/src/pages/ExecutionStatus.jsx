import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { ArrowLeft, Clock, RefreshCcw, XCircle, FileText, CheckCircle2, ShieldCheck, User, Info, Activity } from 'lucide-react';
import api from '../lib/api';

export default function ExecutionStatus() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute('/executions/:id');
  const [execution, setExecution] = useState(null);
  const [currentUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    fetchExecution();
    const interval = setInterval(() => {
       fetchExecution(false);
    }, 2000); // Poll for logs/status every 2s
    
    return () => clearInterval(interval);
  }, [params.id]);

  const fetchExecution = async (showLoading = true) => {
    if(showLoading) setLoading(true);
    try {
      const execRes = await api.get(`/executions/${params.id}`);
      setExecution(execRes.data.data);
      if (execRes.data.data) {
        setLogs(execRes.data.data.logs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const retryExecution = async () => {
    await api.post(`/executions/${params.id}/retry`);
    fetchExecution(true);
  };

  const cancelExecution = async () => {
    if (!confirm('Abort this running workflow?')) return;
    await api.post(`/executions/${params.id}/cancel`);
    fetchExecution(true);
  };

  const submitAction = async (data) => {
    setSubmittingAction(true);
    try {
      await api.post(`/executions/${params.id}/submit-action`, { data });
      await fetchExecution(true);
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.message || 'Failed to submit action');
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading && !execution) return <div className="animate-fade-in"><p>Fetching Execution State...</p></div>;

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'badge-success';
      case 'failed': return 'badge-danger';
      case 'cancelled': return 'badge-danger';
      case 'in_progress': return 'badge-primary';
      case 'awaiting_approval': return 'badge-warning';
      default: return 'badge-neutral';
    }
  };

  const isTerminal = ['completed', 'failed', 'cancelled'].includes(execution?.status?.toLowerCase());

  // Calculate Progress Steps
  const workflowSteps = execution?.workflow?.steps || [];
  const currentStepId = execution?.current_step_id;
  const completedStepIds = new Set(logs.map(l => l.step_id).filter(id => id !== null));

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '100px' }}>
      <button 
        className="btn btn-secondary" 
        style={{ marginBottom: '24px' }}
        onClick={() => setLocation('/')}
      >
        <ArrowLeft size={16} /> Dashboard
      </button>

      {/* PROGRESS TRACKER */}
      {workflowSteps.length > 0 && (
         <div className="card" style={{ marginBottom: '24px', padding: '40px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
               {/* Progress Line */}
               <div style={{ 
                 position: 'absolute', top: '24px', left: '40px', right: '40px', height: '2px', 
                 background: 'var(--border-color)', zIndex: 0 
               }}></div>
               
               {workflowSteps.sort((a,b) => a.order - b.order).map((step, idx) => {
                  const isCompleted = completedStepIds.has(step.id) && step.id !== currentStepId;
                  const isActive = step.id === currentStepId;
                  
                  return (
                    <div key={step.id} style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', flex: 1 }}>
                       <div style={{ 
                         width: '48px', height: '48px', borderRadius: '50%', 
                         background: isCompleted ? 'var(--success)' : (isActive ? 'var(--accent-primary)' : 'var(--bg-secondary)'),
                         border: isActive ? '4px solid var(--accent-glow)' : '2px solid var(--border-color)',
                         display: 'flex', alignItems: 'center', justifyContent: 'center',
                         boxShadow: isActive ? 'var(--shadow-glow)' : 'none',
                         transition: 'all 0.4s ease'
                       }}>
                         {isCompleted ? <CheckCircle2 size={24} color="white"/> : <span style={{ fontWeight: '700', color: isActive ? 'white' : 'var(--text-muted)' }}>{idx + 1}</span>}
                       </div>
                       <div style={{ textAlign: 'center' }}>
                          <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: isActive ? 'white' : 'var(--text-secondary)' }}>{step.name}</p>
                          <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>{step.metadata?.assignee_role}</p>
                       </div>
                    </div>
                  )
               })}
               
               {/* Final End Node */}
                <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', flex: 0.5 }}>
                   <div style={{ 
                     width: '48px', height: '48px', borderRadius: '50%', 
                     background: execution?.status === 'completed' ? 'var(--success)' : 'var(--bg-secondary)',
                     border: '2px solid var(--border-color)',
                     display: 'flex', alignItems: 'center', justifyContent: 'center'
                   }}>
                     <ShieldCheck size={20} color={execution?.status === 'completed' ? 'white' : 'var(--text-muted)'} />
                   </div>
                   <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: execution?.status === 'completed' ? 'var(--success)' : 'var(--text-muted)' }}>END</p>
                </div>
            </div>
         </div>
      )}

      {execution?.status === 'awaiting_approval' && (currentUser.role === execution.current_step?.assignee_role || currentUser.role === 'ADMIN') && (
        <div className="card animate-fade-in" style={{ marginBottom: '24px', border: '1px solid var(--warning)', background: 'rgba(245, 158, 11, 0.05)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--warning)', marginBottom: '12px' }}>
            <Clock size={20} /> Action Required: {execution.current_step?.name}
          </h3>
          
          {/* STEP MESSAGE BOX (Spec #4) */}
          {execution.step_messages?.find(m => m.step_id === execution.current_step_id && (m.role === currentUser.role || currentUser.role === 'ADMIN')) && (
            <div style={{ background: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px', marginBottom: '20px', borderLeft: '4px solid var(--accent-primary)' }}>
               <p style={{ margin: 0, fontSize: '15px', fontStyle: 'italic', color: 'var(--text-primary)' }}>
                  "{execution.step_messages.find(m => m.step_id === execution.current_step_id && (m.role === currentUser.role || currentUser.role === 'ADMIN')).content}"
               </p>
            </div>
          )}

          <p style={{ marginBottom: '20px', color: 'var(--text-primary)' }}>
            This step requires manual validation from a <strong>{execution.current_step?.assignee_role || 'authorized user'}</strong>. 
          </p>
          
          {execution.current_step?.step_type === 'approval' ? (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                className="btn btn-primary" 
                style={{ background: 'var(--success)', border: 'none' }}
                onClick={() => submitAction({ status: 'COMPLETED', decision: 'approved', decision_reason: 'Approved by ' + (currentUser.name || 'System') })}
                disabled={submittingAction}
              >
                <CheckCircle2 size={18} /> Approve Request
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => submitAction({ status: 'COMPLETED', decision: 'rejected', decision_reason: 'Rejected by ' + (currentUser.name || 'System') })}
                disabled={submittingAction}
              >
                <XCircle size={18} /> Reject Request
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>This task requires manual input or verification.</p>
              <button 
                className="btn btn-primary" 
                onClick={() => submitAction({ status: 'COMPLETED', decision: 'completed', decision_reason: 'Marked as completed by ' + (currentUser.name || 'System') })}
                disabled={submittingAction}
              >
                <CheckCircle2 size={18} /> Mark as Completed
              </button>
            </div>
          )}
        </div>
      )}

      {/* Overview Card */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2>Workflow Trace #{execution?.id}</h2>
          <span className={`badge ${getStatusBadge(execution?.status)}`} style={{ padding: '8px 16px', fontSize: '14px' }}>
             {execution?.status?.toUpperCase()}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
           <div>
              <p className="input-label">Initiator</p>
              <h4 style={{ margin: 0 }}><User size={14} /> {execution?.triggered_user?.name || 'Unknown'}</h4>
           </div>
           <div>
              <p className="input-label">Workflow</p>
              <h4 style={{ margin: 0 }}>{execution?.workflow?.name || 'ID: ' + execution?.workflow_id}</h4>
           </div>
           <div>
              <p className="input-label">Started</p>
              <h4 style={{ margin: 0 }}>{new Date(execution?.created_at).toLocaleDateString()}</h4>
           </div>
           <div>
              <p className="input-label">Retries</p>
              <h4 style={{ margin: 0 }}>{execution?.retries} efforts</h4>
           </div>
        </div>

        {!isTerminal && (
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
             <button className="btn btn-danger" onClick={cancelExecution}>
               <XCircle size={16} /> Halt Execution
             </button>
             <button className="btn btn-secondary" onClick={() => fetchExecution(true)}>
               <RefreshCcw size={16} /> Manual Poll
             </button>
          </div>
        )}
        
        {isTerminal && execution?.status !== 'completed' && (
           <div style={{ marginTop: '24px' }}>
             <button className="btn btn-primary" onClick={retryExecution}>
               <RefreshCcw size={16} /> Retry from Stoppage
             </button>
           </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Transaction Logs */}
        <div className="card" style={{ background: 'var(--bg-primary)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
            <Activity size={18} className="gradient-text"/> Audit Trail
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
             {logs.filter(l => l.step_id).length === 0 ? (
               <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Waiting for first step validation...</p>
             ) : (
               logs.filter(l => l.step_id).map((log) => (
                <div key={log.id} style={{
                  background: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px',
                  borderLeft: '4px solid ' + (log.decision === 'approved' ? 'var(--success)' : (log.decision === 'rejected' ? 'var(--danger)' : 'var(--accent-primary)'))
                }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--accent-primary)' }}>{log.step?.name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                   </div>
                   <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                      <strong>{log.approver_name || 'SYSTEM'}</strong> ({log.approver_role || 'Auto'}) 
                      <span style={{ marginLeft: '8px', opacity: 0.8 }}>decision: </span>
                      <span style={{ color: log.decision === 'approved' ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>{log.decision?.toUpperCase() || 'PROCESSED'}</span>
                   </div>
                   {log.decision_reason && (
                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '8px', borderRadius: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                         {log.decision_reason}
                      </div>
                   )}
                </div>
              ))
             )}
          </div>
        </div>

        {/* Payload Data */}
        <div className="card" style={{ background: 'var(--bg-primary)' }}>
           <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
             <FileText size={18} className="gradient-text"/> Payload Snapshot
           </h3>
           <pre style={{ 
             color: 'var(--text-primary)', background: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px', 
             fontSize: '12px', minHeight: '150px', border: '1px solid var(--border-color)', overflow: 'auto'
           }}>
             {JSON.stringify(execution?.data, null, 2)}
           </pre>
           <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
              <Info size={14} /> This represents the immutable data captured at start.
           </div>
        </div>
      </div>
    </div>
  );
}
