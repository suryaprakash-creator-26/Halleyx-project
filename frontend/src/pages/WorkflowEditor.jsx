import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Network, Plus, Settings2, Trash, Pause, Edit2, GitMerge, ChevronRight, Info } from 'lucide-react';
import api from '../lib/api';

export default function WorkflowEditor() {
  const [, params] = useRoute('/workflows/:id/edit');
  const [workflow, setWorkflow] = useState(null);
  const [showStepForm, setShowStepForm] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(null);
  
  const [editingStep, setEditingStep] = useState(null);
  const [stepType, setStepType] = useState('task');
  const [isManual, setIsManual] = useState(false);

  useEffect(() => {
    fetchWorkflow();
  }, [params?.id]);

  const fetchWorkflow = async () => {
    try {
      if (!params?.id) return;
      const { data } = await api.get(`/workflows/${params.id}`);
      setWorkflow(data.data);
    } catch (error) {
      console.error('Failed to fetch workflow:', error);
    }
  };

  const setAsStartStep = async (stepId) => {
    await api.put(`/workflows/${params.id}`, { start_step_id: stepId });
    fetchWorkflow();
  };

  const openEditStep = (step) => {
    setEditingStep(step);
    setStepType(step.step_type);
    setIsManual(step.is_manual === true);
    setShowStepForm(true);
  };

  const addStep = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const stepData = {
      name: fd.get('name'),
      step_type: stepType,
      order: parseInt(fd.get('order')),
      assignee_role: fd.get('role'),
      is_manual: stepType === 'approval' ? isManual : (fd.get('is_manual') === 'on'),
      message_template: fd.get('message_template'),
      metadata: { 
        assignee_email: fd.get('email'),
      }
    };

    if (editingStep) {
      await api.put(`/steps/${editingStep.id}`, stepData);
    } else {
      await api.post(`/workflows/${params.id}/steps`, stepData);
    }
    
    setShowStepForm(false);
    setEditingStep(null);
    fetchWorkflow();
  };

  const deleteStep = async (stepId) => {
    if (!confirm('Are you sure you want to delete this step? This will also remove its rules.')) return;
    await api.delete(`/steps/${stepId}`);
    fetchWorkflow();
  };

  const [ruleRows, setRuleRows] = useState([{ field: '', operator: '==', value: '', logic: '&&' }]);

  const addRuleRow = () => setRuleRows([...ruleRows, { field: '', operator: '==', value: '', logic: '&&' }]);
  const removeRuleRow = (idx) => setRuleRows(ruleRows.filter((_, i) => i !== idx));
  const updateRuleRow = (idx, key, val) => {
    const newRows = [...ruleRows];
    newRows[idx][key] = val;
    setRuleRows(newRows);
  };

  const buildConditionString = (rows) => {
    return rows.map((row, i) => {
      if (!row.field) return '';
      let expr;
      const isString = isNaN(row.value) && row.value !== 'true' && row.value !== 'false';
      const formattedValue = isString ? `"${row.value}"` : row.value;

      if (row.operator === 'contains')    expr = `contains(${row.field}, ${formattedValue})`;
      else if (row.operator === 'startsWith') expr = `startsWith(${row.field}, ${formattedValue})`;
      else if (row.operator === 'endsWith')   expr = `endsWith(${row.field}, ${formattedValue})`;
      else                                  expr = `${row.field} ${row.operator} ${formattedValue}`;
      
      const logic = i < rows.length - 1 ? ` ${row.logic} ` : '';
      return expr + logic;
    }).join('').trim();
  };

  const addRule = async (e, stepId) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const isDefault = fd.get('is_default') === 'on';
    const condition = isDefault ? 'DEFAULT' : buildConditionString(ruleRows);
    const nextStepId = fd.get('next_step');
    
    await api.post(`/steps/${stepId}/rules`, {
      condition,
      next_step_id: nextStepId ? parseInt(nextStepId) : null,
      priority: parseInt(fd.get('priority'))
    });
    
    setShowRuleForm(null);
    setRuleRows([{ field: '', operator: '==', value: '', logic: '&&' }]);
    fetchWorkflow();
  };

  const deleteRule = async (ruleId) => {
    if (!confirm('Delete this rule?')) return;
    await api.delete(`/rules/${ruleId}`);
    fetchWorkflow();
  };

  const getRoutingMap = () => {
    if (!workflow || !workflow.steps) return [];
    const map = [];
    
    workflow.steps.forEach(step => {
      step.rules.forEach(rule => {
        const nextStep = workflow.steps.find(s => s.id === rule.next_step_id);
        map.push({
          from: step.name,
          from_role: step.assignee_role || 'Unknown',
          to: nextStep ? nextStep.name : 'END',
          to_role: nextStep ? nextStep.assignee_role : 'SYSTEM',
          condition: rule.condition === 'DEFAULT' ? 'always' : (typeof rule.condition === 'string' ? rule.condition : 'JSON Rules'),
          is_manual: step.is_manual
        });
      });
    });
    return map;
  };

  const routingMap = getRoutingMap();

  if (!workflow) return <div className="animate-fade-in"><p>Loading graph...</p></div>;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <header className="page-header">
        <div>
          <h1>Editing: {workflow.name}</h1>
          <p>Configure steps and conditional logic branching.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => { setEditingStep(null); setShowStepForm(true); }}>
            <Plus size={16} /> Add Step Node
          </button>
        </div>
      </header>

      {/* START STEP SELECTOR (Module 5) */}
      <div className="card" style={{ marginBottom: '32px', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
          <h4 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitMerge size={20} className="gradient-text" /> Final Sequence Mapping
          </h4>
          <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-end' }}>
             <div className="input-group" style={{ marginBottom: 0, flex: 1 }}>
                <label className="input-label">Select Start Step (The role that fills the initial form)</label>
                <select 
                  className="input" 
                  value={workflow.start_step_id || ''} 
                  onChange={(e) => setAsStartStep(parseInt(e.target.value))}
                >
                  <option value="">No Start Step Selected</option>
                  {workflow.steps.map(s => (
                    <option key={s.id} value={s.id}>{s.name} (assigned to {s.assignee_role})</option>
                  ))}
                </select>
             </div>
             <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '300px' }}>
                Note: The start step determines who sees the "Execute" button. In most cases, this should be the <strong>EMPLOYEE</strong> role.
             </p>
          </div>
      </div>

      {routingMap.length > 0 && (
         <div className="card" style={{ marginBottom: '32px', background: 'var(--bg-primary)', border: '1px solid var(--accent-primary)' }}>
            <h4 style={{ marginBottom: '20px' }}>Role Routing Map (Auto-Generated)</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {routingMap.map((route, i) => (
                  <div key={i} className="badge badge-neutral" style={{ padding: '12px 20px', borderRadius: '12px', position: 'relative', display: 'flex', alignItems: 'center', gap: '12px' }}>
                     <div style={{ textAlign: 'center' }}>
                        <div style={{ color: 'var(--accent-primary)', fontSize: '10px', textTransform: 'uppercase', marginBottom: '4px' }}>From Role</div>
                        <div style={{ fontWeight: 'bold' }}>{route.from_role}</div>
                     </div>
                     <ChevronRight size={16} />
                     <div style={{ textAlign: 'center' }}>
                        <div style={{ color: 'var(--accent-primary)', fontSize: '10px', textTransform: 'uppercase', marginBottom: '4px' }}>To Role</div>
                        <div style={{ fontWeight: 'bold' }}>{route.to_role}</div>
                     </div>
                     <div style={{ position: 'absolute', bottom: '-20px', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontSize: '9px', opacity: 0.6 }}>
                        Rule: {route.condition}
                     </div>
                  </div>
                ))}
            </div>
         </div>
      )}

      {showStepForm && (
        <div className="card" style={{ marginBottom: '32px', border: '1px solid var(--accent-primary)' }}>
          <h3>{editingStep ? `Update Node #${editingStep.id}` : 'Add New Sequence Step'}</h3>
          <form onSubmit={addStep} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px', alignItems: 'end' }}>
               <div className="input-group" style={{ marginBottom: 0 }}>
                 <label className="input-label">Node Name</label>
                 <input name="name" className="input" defaultValue={editingStep?.name || ''} placeholder="e.g. Email Manager" required />
               </div>
               <div className="input-group" style={{ marginBottom: 0 }}>
                 <label className="input-label">Type</label>
                  <select name="type" className="input" value={stepType} onChange={(e) => setStepType(e.target.value)}>
                    <option value="task">User Task (Manual)</option>
                    <option value="approval">Approval (Approve/Reject)</option>
                    <option value="notification">Notification (Automated)</option>
                    <option value="system_check">System Check (Logic only)</option>
                  </select>
               </div>
               <div className="input-group" style={{ marginBottom: 0 }}>
                 <label className="input-label">Order Index</label>
                 <input name="order" type="number" defaultValue={editingStep?.order || "1"} className="input" required />
               </div>
               <div className="input-group" style={{ marginBottom: 0 }}>
                 <label className="input-label">Assignee Role</label>
                 <select name="role" className="input" defaultValue={editingStep?.metadata?.assignee_role || 'EMPLOYEE'}>
                    <option value="EMPLOYEE">Employee</option>
                    <option value="MANAGER">Manager</option>
                    <option value="FINANCE">Finance</option>
                    <option value="CEO">CEO</option>
                    <option value="SYSTEM">System</option>
                 </select>
               </div>
             </div>

             {stepType === 'approval' && (
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div 
                    onClick={() => setIsManual(false)}
                    className={`card ${!isManual ? 'selected-card' : ''}`} 
                    style={{ cursor: 'pointer', padding: '16px', border: !isManual ? '2px solid var(--accent-primary)' : '1px solid var(--bg-secondary)', background: 'rgba(255,255,255,0.02)' }}
                  >
                     <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                       <Settings2 size={18} /> Automatic
                     </h4>
                     <p style={{ fontSize: '12px', marginTop: '8px', color: 'var(--text-muted)' }}>Rule engine evaluates conditions automatically. No human needed.</p>
                  </div>
                  <div 
                    onClick={() => setIsManual(true)}
                    className={`card ${isManual ? 'selected-card' : ''}`} 
                    style={{ cursor: 'pointer', padding: '16px', border: isManual ? '2px solid var(--accent-primary)' : '1px solid var(--bg-secondary)', background: 'rgba(255,255,255,0.02)' }}
                  >
                     <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                       <Pause size={18} /> Manual
                     </h4>
                     <p style={{ fontSize: '12px', marginTop: '8px', color: 'var(--text-muted)' }}>Execution PAUSES at this step. Assigned person must click Approve or Reject.</p>
                  </div>
               </div>
             )}

             <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '16px', alignItems: 'center' }}>
               <div className="input-group" style={{ marginBottom: 0 }}>
                 <label className="input-label">Assignee Email (Optional)</label>
                 <input name="email" className="input" defaultValue={editingStep?.metadata?.assignee_email || ''} placeholder="e.g. john@admin.com" />
               </div>
               {stepType !== 'approval' && (
                 <div className="input-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '8px', height: '100%', paddingTop: '24px' }}>
                    <input name="is_manual" type="checkbox" defaultChecked={editingStep?.is_manual} style={{ width: '18px', height: '18px' }} />
                    <label className="input-label" style={{ marginBottom: 0 }}>Manual Action Required</label>
                 </div>
               )}
               <div style={{ display: 'flex', gap: '8px', paddingTop: '24px' }}>
                 <button className="btn btn-primary" type="submit">{editingStep ? 'Update Node' : 'Deploy'}</button>
                 <button className="btn btn-secondary" type="button" onClick={() => { setShowStepForm(false); setEditingStep(null); }}>Cancel</button>
               </div>
             </div>

             <div className="input-group" style={{ marginTop: '20px' }}>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Info size={14} /> Message Template (Auto-filled communications)
                </label>
                <textarea 
                  name="message_template" 
                  className="input" 
                  rows="2"
                  placeholder="e.g. Hello {{employee_name}}, your request for {{amount}} was approved."
                  defaultValue={editingStep?.message_template || ''}
                />
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Placeholders available: {"{{employee_name}}"}, {"{{amount}}"}, {"{{description}}"}, {"{{current_time}}"}
                </p>
             </div>
          </form>
        </div>
      )}

      <div>
        {workflow.steps.length === 0 ? (
           <p style={{ textAlign: 'center', padding: '40px' }}>No steps exist. Start building your logic tree!</p>
        ) : (
          workflow.steps.sort((a,b) => a.order - b.order).map((step) => (
            <div key={step.id} className="step-node" style={{ borderLeft: `6px solid ${workflow.start_step_id === step.id ? 'var(--accent-primary)' : 'transparent'}`, position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ 
                    width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-secondary)', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--accent-primary)'
                  }}>
                    {step.order}
                  </div>
                  <div>
                    <h3 style={{ margin: 0 }}>{step.name}</h3>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                       <span className="badge badge-neutral">{step.step_type} {step.metadata?.is_manual ? '(Manual)' : '(Auto)'}</span>
                       <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Assigned: {step.metadata?.assignee_role}</span>
                       {workflow.start_step_id === step.id && <span className="badge badge-success">TRIGGER START</span>}
                    </div>
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-icon" onClick={() => openEditStep(step)} title="Edit Step"><Edit2 size={16} /></button>
                  <button className="btn btn-icon btn-danger" onClick={() => deleteStep(step.id)} title="Delete Step"><Trash size={16} /></button>
                  <button className="btn btn-primary btn-sm" onClick={() => setShowRuleForm(step.id)}><Plus size={14} /> Add Rule</button>
                </div>
              </div>

                <div style={{ marginTop: '24px', marginLeft: '56px' }}>
                   <p style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1.2px', color: 'var(--text-muted)', marginBottom: '8px' }}>Branching Logic Flow</p>
                   {step.rules.sort((a,b) => a.priority - b.priority).map(r => (
                     <div key={r.id} className="rule-node" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '8px 16px', borderRadius: '6px', marginBottom: '8px' }}>
                       <div>
                         <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>IF</span> {r.condition === 'DEFAULT' ? <span className="badge badge-neutral">DEFAULT PATH</span> : <code>{typeof r.condition === 'string' ? r.condition : JSON.stringify(r.condition)}</code>} 
                         <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold', marginLeft: '8px' }}>THEN GOTO</span> <span className="badge badge-primary">{r.next_step ? r.next_step.name : 'END'}</span>
                       </div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>P{r.priority}</span>
                          <button className="btn btn-icon btn-danger" style={{ padding: '4px' }} onClick={() => deleteRule(r.id)}><Trash size={14} /></button>
                       </div>
                     </div>
                   ))}
                </div>

              {/* RULE FORM FOR THIS STEP */}
              {showRuleForm === step.id && (
                <div className="card animate-scale-in" style={{ marginTop: '16px', marginLeft: '56px', background: 'var(--bg-secondary)', border: '1px dashed var(--accent-primary)' }}>
                  <h4 style={{ marginBottom: '16px' }}>Build Conditional Branch</h4>
                  <form onSubmit={(e) => addRule(e, step.id)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <input name="is_default" id={`def-${step.id}`} type="checkbox" style={{ width: '18px', height: '18px' }} onChange={e => {
                           if (e.target.checked) setRuleRows([]);
                           else setRuleRows([{ field: '', operator: '==', value: '', logic: '&&' }]);
                        }} />
                        <label htmlFor={`def-${step.id}`} className="input-label" style={{ marginBottom: 0 }}>Set as DEFAULT (catch-all fallback)</label>
                    </div>

                    {!document.getElementById(`def-${step.id}`)?.checked && ruleRows.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px' }}>
                        {ruleRows.map((row, idx) => (
                           <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1.5fr 80px 40px', gap: '12px', alignItems: 'center' }}>
                              <select className="input" value={row.field} onChange={e => updateRuleRow(idx, 'field', e.target.value)}>
                                <option value="">Pick Field</option>
                                {Object.keys(workflow.input_schema || {}).map(f => <option key={f} value={f}>{f}</option>)}
                              </select>
                              <select className="input" value={row.operator} onChange={e => updateRuleRow(idx, 'operator', e.target.value)}>
                                 <option value="==">==</option>
                                 <option value="!=">!=</option>
                                 <option value=">">&gt;</option>
                                 <option value="<">&lt;</option>
                                 <option value="contains">contains</option>
                                 <option value="startsWith">startsWith</option>
                              </select>
                              <input className="input" placeholder="Value" value={row.value} onChange={e => updateRuleRow(idx, 'value', e.target.value)} />
                              {idx < ruleRows.length - 1 ? (
                                <select className="input" value={row.logic} onChange={e => updateRuleRow(idx, 'logic', e.target.value)}>
                                  <option value="&&">AND</option>
                                  <option value="||">OR</option>
                                </select>
                              ) : <div />}
                              <button type="button" className="btn btn-icon btn-danger" onClick={() => removeRuleRow(idx)}><Trash size={14} /></button>
                           </div>
                        ))}
                        <button type="button" className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }} onClick={addRuleRow}>+ Add Condition</button>
                        
                        <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--accent-primary)' }}>
                          Generated logic: <code>{buildConditionString(ruleRows)}</code>
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">Target Next Step</label>
                        <select name="next_step" className="input">
                          <option value="">End Workflow</option>
                          {workflow.steps.filter(s => s.id !== step.id).map(s => (
                            <option key={s.id} value={s.id}>{s.name} (Step {s.order})</option>
                          ))}
                        </select>
                      </div>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">Rule Priority</label>
                        <input name="priority" type="number" defaultValue="1" className="input" />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                       <button className="btn btn-primary" type="submit">Save Branching Rule</button>
                       <button className="btn btn-secondary" type="button" onClick={() => setShowRuleForm(null)}>Cancel</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
