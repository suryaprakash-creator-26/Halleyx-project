import { useState } from 'react';
import { useLocation } from 'wouter';
import { GitBranch, PlusCircle, ArrowLeft, Trash } from 'lucide-react';
import api from '../lib/api';

export default function CreateWorkflow() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState('');
  const [version, setVersion] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [fields, setFields] = useState([
    { name: 'amount', type: 'number', required: true, visible_to: ['EMPLOYEE'], enabled: true, options: '' },
    { name: 'country', type: 'string', required: true, visible_to: ['EMPLOYEE'], enabled: true, options: '' }
  ]);
  
  const [error, setError] = useState('');

  const addField = () => {
    setFields([...fields, { name: '', type: 'string', required: false, visible_to: ['EMPLOYEE'], enabled: true, options: '' }]);
  };

  const removeField = (index) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const updateField = (index, key, value) => {
    const newFields = [...fields];
    newFields[index][key] = value;
    setFields(newFields);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const input_schema = {};
      fields.forEach(f => {
        if (!f.name) return;
        input_schema[f.name] = {
          type: f.type,
          required: f.required,
          visible_to: f.visible_to,
          enabled: f.enabled !== false
        };
        if (f.type === 'select' && f.options) {
          input_schema[f.name].options = f.options.split(',').map(o => o.trim()).filter(o => o);
        }
      });
      
      const { data } = await api.post('/workflows', {
        name,
        version,
        is_active: isActive,
        input_schema
      });
      
      setLocation(`/workflows/${data.data.id}/edit`);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <button 
        className="btn btn-secondary" 
        style={{ marginBottom: '24px' }}
        onClick={() => setLocation('/')}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <GitBranch size={24} className="gradient-text" /> 
          Define New Engine Workflow
        </h2>
        <p style={{ marginBottom: '24px' }}>Create the overarching container for your sequence graph.</p>

        {error && <div className="badge badge-danger" style={{ marginBottom: '16px', padding: '8px 16px', width: '100%' }}>{error}</div>}

        <form onSubmit={handleCreate}>
          <div className="input-group">
            <label className="input-label">Workflow Name</label>
            <input 
              className="input" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="e.g. Leave Approval Engine"
              required 
            />
          </div>

          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="input-label">Version</label>
              <input 
                type="number" 
                className="input" 
                value={version} 
                onChange={e => setVersion(parseInt(e.target.value))} 
                min="1" 
              />
            </div>
            
            <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="input-label">Status</label>
              <select 
                className="input" 
                value={isActive} 
                onChange={e => setIsActive(e.target.value === 'true')}
              >
                <option value="true">Active & Publishable</option>
                <option value="false">Draft / Testing</option>
              </select>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Input Schema Builder</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '8px' }}>
               {fields.map((field, idx) => (
                 <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr 40px', gap: '12px', alignItems: 'start' }}>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <input className="input" placeholder="Field Name" value={field.name} onChange={e => updateField(idx, 'name', e.target.value)} required />
                    </div>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <select className="input" value={field.type} onChange={e => updateField(idx, 'type', e.target.value)}>
                        <option value="string">String</option>
                        <option value="number">Number</option>
                        <option value="select">Select (Dropdown)</option>
                        <option value="date">Date</option>
                        <option value="boolean">Boolean</option>
                      </select>
                    </div>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                       <select className="input" multiple value={field.visible_to} onChange={e => updateField(idx, 'visible_to', Array.from(e.target.selectedOptions, o => o.value))}>
                          <option value="EMPLOYEE">Employee</option>
                          <option value="MANAGER">Manager</option>
                          <option value="FINANCE">Finance</option>
                          <option value="CEO">CEO</option>
                       </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                       <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                          <input type="checkbox" checked={field.required} onChange={e => updateField(idx, 'required', e.target.checked)} /> Required
                       </label>
                       <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                          <input type="checkbox" checked={field.enabled} onChange={e => updateField(idx, 'enabled', e.target.checked)} /> Visible
                       </label>
                    </div>
                    <button type="button" className="btn btn-icon btn-danger" onClick={() => removeField(idx)} style={{ padding: '8px' }}><Trash size={16} /></button>
                    
                    {field.type === 'select' && (
                      <div className="input-group" style={{ gridColumn: 'span 4', marginTop: '-8px' }}>
                        <input className="input" style={{ fontSize: '12px', height: '32px' }} placeholder="Options (comma separated): High, Medium, Low" value={field.options} onChange={e => updateField(idx, 'options', e.target.value)} />
                      </div>
                    )}
                 </div>
               ))}
               <button type="button" className="btn btn-secondary" onClick={addField} style={{ width: 'fit-content', padding: '6px 16px', fontSize: '13px' }}>
                 <PlusCircle size={14} /> Add Field
               </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '32px' }}>
            <PlusCircle size={18} /> Initialize Workflow Canvas
          </button>
        </form>
      </div>
    </div>
  );
}
