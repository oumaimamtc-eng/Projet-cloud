import React, { useState, useEffect } from 'react';
import { Bell, User, Lock, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService, chatService } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [form, setForm]     = useState({ username: user?.username || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    chatService.getNotifications().then(({ data }) => {
      setNotifications(data.data);
      setUnreadCount(data.unreadCount);
    }).catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const { data } = await userService.update(user._id, form);
      updateUser(data.data);
      toast.success('Profil mis à jour');
    } catch {} finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirm) { toast.error('Mots de passe différents'); return; }
    setSaving(true);
    try {
      await userService.changePassword(user._id, { currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      toast.success('Mot de passe changé');
      setPwdForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch {} finally { setSaving(false); }
  };

  const markAllRead = async () => {
    try { await chatService.markAllRead(); setNotifications(n => n.map(x => ({ ...x, isRead: true }))); setUnreadCount(0); } catch {}
  };

  const notifIcons = { task_assigned: '📋', task_updated: '✏️', task_commented: '💬', project_invite: '📁', message: '💬', deadline: '⏰' };

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="page-header">
        <h1>Mon Profil</h1>
      </div>
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-secondary)', padding: 4, borderRadius: 'var(--radius)', marginBottom: 20, width: 'fit-content' }}>
        {[
          { key: 'profile', label: 'Profil', icon: User },
          { key: 'security', label: 'Sécurité', icon: Lock },
          { key: 'notifications', label: `Notifications ${unreadCount > 0 ? `(${unreadCount})` : ''}`, icon: Bell },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} className={`btn ${tab === key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(key)}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 18 }}>{user?.username}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{user?.email}</div>
              <span className={`badge badge-${user?.role}`} style={{ marginTop: 4 }}>{user?.role}</span>
            </div>
          </div>
          <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Nom d'utilisateur</label>
              <input className="form-input" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={user?.email} disabled style={{ opacity: 0.6 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Rôle</label>
              <input className="form-input" value={user?.role} disabled style={{ opacity: 0.6 }} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={saving} style={{ alignSelf: 'flex-start' }}>
              {saving ? 'Sauvegarde...' : 'Mettre à jour'}
            </button>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Changer le mot de passe</h3>
          <form onSubmit={changePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { label: 'Mot de passe actuel', field: 'currentPassword' },
              { label: 'Nouveau mot de passe', field: 'newPassword' },
              { label: 'Confirmer', field: 'confirm' },
            ].map(({ label, field }) => (
              <div className="form-group" key={field}>
                <label className="form-label">{label}</label>
                <input type="password" className="form-input" value={pwdForm[field]} onChange={e => setPwdForm(f => ({ ...f, [field]: e.target.value }))} required />
              </div>
            ))}
            <button className="btn btn-primary" type="submit" disabled={saving} style={{ alignSelf: 'flex-start' }}>
              {saving ? '...' : 'Changer le mot de passe'}
            </button>
          </form>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600 }}>Notifications ({notifications.length})</h3>
            {unreadCount > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={markAllRead}><CheckCheck size={14} /> Tout marquer lu</button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="empty-state"><Bell size={32} /><p>Aucune notification</p></div>
          ) : notifications.map(n => (
            <div key={n._id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: n.isRead ? 'transparent' : 'var(--accent-light)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 20 }}>{notifIcons[n.type] || '🔔'}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: n.isRead ? 400 : 600, fontSize: 14 }}>{n.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{n.body}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{format(new Date(n.createdAt), 'dd/MM/yyyy HH:mm')}</div>
              </div>
              {!n.isRead && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, marginTop: 4 }} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
