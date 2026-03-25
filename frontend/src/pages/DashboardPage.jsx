import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, CheckSquare, Clock, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { projectService, taskService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const COLORS = {
  todo: '#64748b', in_progress: '#3b82f6', done: '#10b981',
  low: '#10b981', medium: '#f59e0b', high: '#ef4444', urgent: '#dc2626',
};

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ projects: {}, tasks: {} });
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [projectStats, { data: projects }] = await Promise.all([
          projectService.getStats(),
          projectService.getAll({ limit: 5 }),
        ]);
        setStats(prev => ({ ...prev, projects: projectStats.data.data }));
        setRecentProjects(projects.data);

        const taskStats = await taskService.getStats({});
        setStats(prev => ({ ...prev, tasks: taskStats.data.data }));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  const taskByStatus = (stats.tasks.byStatus || []).map(s => ({
    name: s._id === 'todo' ? 'À Faire' : s._id === 'in_progress' ? 'En Cours' : 'Terminé',
    value: s.count, key: s._id,
  }));

  const taskByPriority = (stats.tasks.byPriority || []).map(p => ({
    name: p._id === 'low' ? 'Basse' : p._id === 'medium' ? 'Moyenne' : p._id === 'high' ? 'Haute' : 'Urgente',
    count: p.count, key: p._id,
  }));

  const totalTasks  = taskByStatus.reduce((s, t) => s + t.value, 0);
  const doneTasks   = taskByStatus.find(t => t.key === 'done')?.value || 0;
  const activeTasks = taskByStatus.find(t => t.key === 'in_progress')?.value || 0;
  const totalProjects = stats.projects.total || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Bonjour, {user?.username} 👋</h1>
          <p className="page-subtitle">Voici un aperçu de votre activité</p>
        </div>
        <Link to="/projects" className="btn btn-primary">
          <Plus size={16} /> Nouveau Projet
        </Link>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Projets Actifs', value: totalProjects, icon: FolderKanban, color: '#6366f1', bg: 'rgba(99,102,241,0.15)' },
          { label: 'Tâches Totales', value: totalTasks,    icon: CheckSquare,  color: '#3b82f6', bg: 'rgba(59,130,246,0.15)' },
          { label: 'En Cours',       value: activeTasks,   icon: Clock,        color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
          { label: 'Terminées',      value: doneTasks,     icon: TrendingUp,   color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon" style={{ background: bg }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <div className="stat-value" style={{ color }}>{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Tâches par Statut</h3>
          {taskByStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={taskByStatus} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={4}>
                  {taskByStatus.map(entry => <Cell key={entry.key} fill={COLORS[entry.key]} />)}
                </Pie>
                <Tooltip formatter={(v) => [`${v} tâches`]} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                <Legend formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="empty-state" style={{ padding: 40 }}><p>Aucune tâche</p></div>}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Tâches par Priorité</h3>
          {taskByPriority.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={taskByPriority} barSize={32}>
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {taskByPriority.map(entry => <Cell key={entry.key} fill={COLORS[entry.key]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="empty-state" style={{ padding: 40 }}><p>Aucune tâche</p></div>}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600 }}>Projets Récents</h3>
          <Link to="/projects" className="btn btn-ghost btn-sm" style={{ color: 'var(--accent)' }}>
            Voir tout <ArrowRight size={14} />
          </Link>
        </div>
        {recentProjects.length === 0 ? (
          <div className="empty-state" style={{ padding: 32 }}>
            <FolderKanban size={32} />
            <p>Aucun projet. <Link to="/projects" style={{ color: 'var(--accent)' }}>Créer le premier</Link></p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Projet</th><th>Statut</th><th>Membres</th><th>Fin prévue</th>
              </tr>
            </thead>
            <tbody>
              {recentProjects.map(p => (
                <tr key={p._id}>
                  <td>
                    <Link to={`/projects/${p._id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 500 }}>
                      {p.name}
                    </Link>
                  </td>
                  <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                  <td>{p.members?.length || 0} membre{p.members?.length !== 1 ? 's' : ''}</td>
                  <td className="text-muted text-sm">{p.endDate ? format(new Date(p.endDate), 'dd MMM yyyy') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
