import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, Eye, Clock, Info, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import api from '../lib/api';

const AuditLogs = () => {
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedRows, setExpandedRows] = useState(new Set());

  const fetchExecutions = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/executions');
      if (data.success) {
        setExecutions(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExecutions();
  }, []);

  const toggleRow = (id) => {
    const newRows = new Set(expandedRows);
    if (newRows.has(id)) newRows.delete(id);
    else newRows.add(id);
    setExpandedRows(newRows);
  };

  const filteredExecutions = executions.filter(ex => {
    const workflowName = ex.workflow?.name || 'Unknown';
    const matchesSearch = workflowName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         ex.id.toString().includes(searchTerm);
    const matchesStatus = statusFilter === 'ALL' || ex.status?.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return <span className="badge badge-success">Completed</span>;
      case 'in_progress': return <span className="badge badge-primary">Running</span>;
      case 'awaiting_approval': return <span className="badge badge-warning">Awaiting Approval</span>;
      case 'failed': return <span className="badge badge-danger">Failed</span>;
      case 'cancelled': return <span className="badge badge-danger">Cancelled</span>;
      default: return <span className="badge badge-neutral">{status?.toUpperCase()}</span>;
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Audit Explorer</h1>
          <p>Real-time visibility into every workflow execution and logic path.</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchExecutions} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="grid-cards" style={{ marginBottom: '40px', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="card">
          <p className="input-label">Total Logs</p>
          <h2 style={{ margin: 0 }}>{executions.length}</h2>
        </div>
        <div className="card">
          <p className="input-label">Completed</p>
          <h2 style={{ margin: 0, color: 'var(--success)' }}>{executions.filter(e => e.status?.toLowerCase() === 'completed').length}</h2>
        </div>
        <div className="card">
          <p className="input-label">Running</p>
          <h2 style={{ margin: 0, color: 'var(--accent-primary)' }}>{executions.filter(e => e.status?.toLowerCase() === 'in_progress').length}</h2>
        </div>
        <div className="card">
          <p className="input-label">Action Required</p>
          <h2 style={{ margin: 0, color: 'var(--danger)' }}>{executions.filter(e => e.status?.toLowerCase() === 'awaiting_approval').length}</h2>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search by ID or workflow name..." 
            className="input" 
            style={{ paddingLeft: '40px' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={18} style={{ color: 'var(--text-muted)' }} />
          <select 
            className="input" 
            style={{ width: '180px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_PROGRESS">Running</option>
            <option value="AWAITING_APPROVAL">Pending Action</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
            <tr>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>ID</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Workflow</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Submitted By</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Current Step</th>
              <th style={{ padding: '16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Logs</th>
            </tr>
          </thead>
          <tbody>
            {filteredExecutions.map(ex => (
              <React.Fragment key={ex.id}>
                <tr 
                  style={{ borderBottom: '1px solid var(--border-color)', cursor: 'pointer', background: expandedRows.has(ex.id) ? 'rgba(255,255,255,0.03)' : 'transparent' }} 
                  onClick={() => toggleRow(ex.id)} 
                  className="table-row"
                >
                  <td style={{ padding: '16px', fontWeight: 'bold' }}>#{ex.id}</td>
                  <td style={{ padding: '16px' }}>{ex.workflow?.name || 'Unknown'}</td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                       <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--accent-primary)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                          {ex.triggered_user?.name?.charAt(0) || 'U'}
                       </div>
                       {ex.triggered_user?.name || 'Unknown'}
                    </div>
                  </td>
                  <td style={{ padding: '16px' }}>
                    {ex.current_step ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} style={{ color: 'var(--accent-primary)' }} />
                        {ex.current_step.name}
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={{ padding: '16px' }}>{getStatusBadge(ex.status)}</td>
                  <td style={{ padding: '16px', textAlign: 'right' }}>
                    <button className="btn btn-icon" style={{ transform: expandedRows.has(ex.id) ? 'rotate(90deg)' : 'none', transition: '0.2s' }}>
                        <ChevronRight size={18} />
                    </button>
                  </td>
                </tr>
                {expandedRows.has(ex.id) && (
                  <tr>
                    <td colSpan="6" style={{ background: 'rgba(0,0,0,0.1)', padding: '24px' }}>
                       <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Full Traceability Record</p>
                          {ex.logs?.filter(l => l.step_id).length === 0 ? (
                            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No step logs available for this execution yet.</p>
                          ) : (
                            ex.logs?.filter(l => l.step_id).map((log, li) => (
                              <div key={li} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1.5fr 2fr', gap: '20px', padding: '16px', background: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                                <div>
                                   <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginBottom: '4px' }}>STEP NAME</div>
                                   <div style={{ fontWeight: 'bold' }}>{log.step?.name || 'Generic Step'}</div>
                                   <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{log.step?.step_type || 'system'}</div>
                                </div>
                                <div>
                                   <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginBottom: '4px' }}>APPROVER</div>
                                   <div style={{ fontWeight: 'bold' }}>{log.approver_name || 'SYSTEM'}</div>
                                   <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{log.approver_role || 'Automation'}</div>
                                </div>
                                <div>
                                   <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginBottom: '4px' }}>DECISION</div>
                                   <span style={{ 
                                      padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold',
                                      background: log.decision === 'approved' ? 'rgba(46,213,115,0.1)' : 'rgba(255,107,129,0.1)',
                                      color: log.decision === 'approved' ? '#2ed573' : '#ff6b81'
                                   }}>
                                      {log.decision?.toUpperCase() || 'PROCESSED'}
                                   </span>
                                </div>
                                <div>
                                   <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginBottom: '4px' }}>RULE MATCHED</div>
                                   <div style={{ fontSize: '12px', fontFamily: 'monospace', wordBreak: 'break-all' }}>{log.decision_reason || 'N/A'}</div>
                                </div>
                                <div>
                                   <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginBottom: '4px' }}>FORWARDED TO</div>
                                   <div style={{ fontSize: '12px' }}>{log.forwarded_to_step || 'End of Flow'}</div>
                                   {log.forwarded_by_name && (
                                     <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>By: {log.forwarded_by_name}</div>
                                   )}
                                </div>
                              </div>
                            ))
                          )}
                          <div style={{ textAlign: 'center', marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'center' }}>
                             <Link href={`/executions/${ex.id}`} className="btn btn-secondary btn-sm">Technical Trace</Link>
                          </div>
                       </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {filteredExecutions.length === 0 && !loading && (
              <tr>
                <td colSpan="6" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Info size={40} style={{ marginBottom: '12px', opacity: 0.5 }} />
                  <p>No executions found matching your criteria.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      <style>{`
        .table-row:hover {
          background: rgba(255,255,255,0.02);
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default AuditLogs;
