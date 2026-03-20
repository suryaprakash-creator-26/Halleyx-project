import { useState } from 'react';
import api from '../lib/api';
import { Activity, KeyRound } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', { email });
      onLogin(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid Credentials. Use a valid seeded email.');
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <div className="card animate-fade-in" style={{ width: '400px', padding: '40px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginBottom: '8px' }}>
          <Activity size={28} className="gradient-text"/> Engine API
        </h2>
        <p style={{ textAlign: 'center', marginBottom: '32px', color: 'var(--text-secondary)' }}>Workflow Access Portal</p>

        {error && <div className="badge badge-danger" style={{ marginBottom: '16px', padding: '8px', display: 'block', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Work Email / User ID</label>
            <input 
              className="input" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@company.com" 
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
             <KeyRound size={16} /> Authenticate Session
          </button>
        </form>

        <div style={{ marginTop: '32px', fontSize: '12px', color: 'var(--text-muted)' }}>
          <p><strong>Demo Seeds Available:</strong></p>
          <ul style={{ paddingLeft: '16px', marginTop: '8px', lineHeight: '1.6' }}>
            <li>admin@company.com (ADMIN)</li>
            <li>john@company.com (EMPLOYEE)</li>
            <li>manager@company.com (MANAGER)</li>
            <li>finance@company.com (FINANCE)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
