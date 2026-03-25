import React, { useState, useEffect, useCallback } from 'react';
import { Search, UserX, UserCheck, Trash2, Shield } from 'lucide-react';
import { userService } from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const UsersPage = () => {
  const { user: me } = useAuth();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', role: '', isBlocked: '' });

  const load = useCallback(async () => {
    try {
      const params = {};
      if (filters.search)    params.search    = filters.search;
      if (filters.role)      params.role      = filters.role;
      if (filters.isBlocked) params.isBlocked = filters.isBlocked;
      const { data } = await userService.getAll(params);
      setUsers(data.data);
    } catch {} finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const block   = async (id) => { try { await userService.block(id);   toast.success('Utilisateur bloqué');   load(); } catch {} };
  const unblock = async (id) => { try { await userService.unblock(id); toast.success('Utilisateur débloqué'); load(); } catch {} };
  const remove  = async (id) => {
    if (!window.confirm('Supprimer cet utilisateur?')) return;
    try { await userService.delete(id); toast.success('Supprimé'); load(); } catch {}
  };
  const promote = async (id) => {
    try { await userService.update(id, { role: 'admin' }); toast.success('Promu admin'); load(); } catch {}
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gestion des Utilisateurs</h1>
          <p className="page-subtitle">{users.length} utilisateur{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <Search size={16} />
          <input placeholder="Rechercher par nom ou email..." value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        <select className="form-select" style={{ width: 150 }} value={filters.role} onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}>
          <option value="">Tous les rôles</option>
          {['admin','member','guest'].map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="form-select" style={{ width: 160 }} value={filters.isBlocked} onChange={e => setFilters(f => ({ ...f, isBlocked: e.target.value }))}>
          <option value="">Tous les statuts</option>
          <option value="false">Actifs</option>
          <option value="true">Bloqués</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div> : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Inscrit le</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="task-avatar" style={{ width: 32, height: 32, fontSize: 12, flexShrink: 0 }}>
                        {u.username?.[0]?.toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 500 }}>{u.username}</span>
                      {u._id === me._id && <span style={{ fontSize: 10, color: 'var(--accent)' }}>(vous)</span>}
                    </div>
                  </td>
                  <td className="text-muted text-sm">{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12,
                      color: u.isBlocked ? 'var(--danger)' : 'var(--success)' }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: u.isBlocked ? 'var(--danger)' : 'var(--success)', display: 'inline-block' }} />
                      {u.isBlocked ? 'Bloqué' : 'Actif'}
                    </span>
                  </td>
                  <td className="text-muted text-sm">{format(new Date(u.createdAt), 'dd/MM/yyyy')}</td>
                  <td>
                    {u._id !== me._id && (
                      <div className="flex gap-2">
                        {u.isBlocked
                          ? <button title="Débloquer" className="btn btn-ghost btn-icon btn-sm" onClick={() => unblock(u._id)}><UserCheck size={14} color="var(--success)" /></button>
                          : <button title="Bloquer"   className="btn btn-ghost btn-icon btn-sm" onClick={() => block(u._id)}>  <UserX    size={14} color="var(--warning)" /></button>
                        }
                        {u.role !== 'admin' && (
                          <button title="Promouvoir admin" className="btn btn-ghost btn-icon btn-sm" onClick={() => promote(u._id)}><Shield size={14} color="var(--accent)" /></button>
                        )}
                        <button title="Supprimer" className="btn btn-danger btn-icon btn-sm" onClick={() => remove(u._id)}><Trash2 size={14} /></button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && users.length === 0 && (
          <div className="empty-state"><p>Aucun utilisateur trouvé</p></div>
        )}
      </div>
    </div>
  );
};

export default UsersPage;
