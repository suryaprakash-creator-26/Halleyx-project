import { Route, Switch, useLocation } from 'wouter';
import { useState, useEffect } from 'react';
import { Activity, GitMerge, LayoutDashboard, PlayCircle, Settings, LogOut, ShieldCheck, User } from 'lucide-react';

import Dashboard from './pages/Dashboard';
import CreateWorkflow from './pages/CreateWorkflow';
import WorkflowEditor from './pages/WorkflowEditor';
import ExecuteWorkflow from './pages/ExecuteWorkflow';
import ExecutionStatus from './pages/ExecutionStatus';
import MySubmissions from './pages/MySubmissions';
import AuditLogs from './pages/AuditLogs';
import Login from './pages/Login';

const Sidebar = ({ user, onLogout }) => {
  const [location, setLocation] = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'FINANCE', 'CEO', 'EMPLOYEE'] },
    { name: 'My Submissions', path: '/my-submissions', icon: User, roles: ['EMPLOYEE', 'MANAGER', 'FINANCE', 'CEO', 'ADMIN'] },
    { name: 'Workflow Manager', path: '/create', icon: GitMerge, roles: ['ADMIN'] },
    { name: 'Audit Explorer', path: '/audit', icon: Activity, roles: ['ADMIN'] },
  ];

  const filteredItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <aside className="sidebar">
      <div style={{ padding: '12px 16px', marginBottom: '24px' }}>
        <h2 className="gradient-text" style={{ fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={24} /> Engine.io
        </h2>
      </div>
      
      <div style={{ padding: '0 16px', marginBottom: '20px' }}>
        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '14px', fontWeight: '600', color: 'white', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{user.name}</p>
              <p style={{ fontSize: '11px', color: 'var(--accent-primary)', fontWeight: '700' }}>{user.role}</p>
            </div>
          </div>
        </div>
      </div>

      {navItems.filter(i => i.roles.includes(user.role)).map((item) => {
        const Icon = item.icon;
        const isActive = location === item.path;
        return (
          <button 
            key={item.path}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setLocation(item.path)}
            style={{ border: 'none', background: isActive ? '' : 'transparent', width: '100%', textAlign: 'left', cursor: 'pointer' }}
          >
            <Icon size={18} />
            {item.name}
          </button>
        );
      })}

      <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid var(--border-color)' }}>
         <button className="nav-item" style={{ border: 'none', background: 'transparent', width: '100%', textAlign: 'left', cursor: 'pointer' }}>
            <Settings size={18} />
            Settings
         </button>
         <button className="nav-item" onClick={onLogout} style={{ border: 'none', background: 'transparent', width: '100%', textAlign: 'left', cursor: 'pointer', color: 'var(--danger)' }}>
            <LogOut size={18} />
            Sign Out
         </button>
      </div>
    </aside>
  );
};

function App() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));

  const handleLogin = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-layout">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="main-content">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/create" component={CreateWorkflow} />
          <Route path="/my-submissions" component={MySubmissions} />
          <Route path="/workflows/:id/edit" component={WorkflowEditor} />
          <Route path="/workflows/:id/execute" component={ExecuteWorkflow} />
          <Route path="/executions/:id" component={ExecutionStatus} />
          <Route path="/audit" component={AuditLogs} />
          <Route>
            <div className="card">
              <h2>404 - Page Not Found</h2>
              <p>The requested engine route does not exist.</p>
            </div>
          </Route>
        </Switch>
      </main>
    </div>
  );
}

export default App;
