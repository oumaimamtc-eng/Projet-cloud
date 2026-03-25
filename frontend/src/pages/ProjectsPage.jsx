import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, FolderKanban, Users, Calendar } from 'lucide-react';
import { projectService, categoryService } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ProjectModal = ({ onClose, onSaved, categories }) => {
  const [form, setForm] = useState({ name: '', description: '', startDate: '', endDate: '', status: 'active', category: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await projectService.create({ ...form, category: form.category || undefined });
      toast.success('Projet créé!');
      onSaved();
      onClose();
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Nouveau Projet</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {[
              { label: 'Nom du projet *', field: 'name', type: 'text' },
              { label: 'Date de début *', field: 'startDate', type: 'date' },
              { label: 'Date de fin',     field: 'endDate',   type: 'date' },
            ].map(({ label, field, type }) => (
              <div className="form-group" key={field}>
                <label className="form-label">{label}</label>
                <input className="form-input" type={type} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} required={label.includes('*')} />
              </div>
            ))}
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  {['active','paused','completed','archived'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Catégorie</label>
                <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  <option value="">— Aucune —</option>
                  {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Création...' : 'Créer'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ProjectsPage = () => {
  const [projects, setProjects]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [filters, setFilters]       = useState({ name: '', status: '', categoryId: '' });

  const load = useCallback(async () => {
    try {
      const params = {};
      if (filters.name)       params.name       = filters.name;
      if (filters.status)     params.status     = filters.status;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      const [{ data: proj }, { data: cats }] = await Promise.all([
        projectService.getAll(params),
        categoryService.getAll(),
      ]);
      setProjects(proj.data);
      setCategories(cats.data);
    } catch {} finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Projets</h1>
          <p className="page-subtitle">{projects.length} projet{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Nouveau Projet
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <Search size={16} />
          <input placeholder="Rechercher un projet..." value={filters.name} onChange={e => setFilters(f => ({ ...f, name: e.target.value }))} />
        </div>
        <select className="form-select" style={{ width: 160 }} value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">Tous les statuts</option>
          {['active','paused','completed','archived'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-select" style={{ width: 180 }} value={filters.categoryId} onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value }))}>
          <option value="">Toutes catégories</option>
          {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <FolderKanban size={48} />
          <p>Aucun projet trouvé</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Créer un projet</button>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map(p => (
            <Link key={p._id} to={`/projects/${p._id}`} className="project-card">
              <div className="project-card-header">
                <div>
                  <div className="project-card-title">{p.name}</div>
                  {p.category && (
                    <span style={{ fontSize: 11, color: p.category.color || 'var(--accent)', background: `${p.category.color}22` || 'var(--accent-light)', padding: '2px 8px', borderRadius: 20, marginTop: 4, display: 'inline-block' }}>
                      {p.category.name}
                    </span>
                  )}
                </div>
                <span className={`badge badge-${p.status}`}>{p.status}</span>
              </div>
              <p className="project-card-desc">{p.description || 'Aucune description'}</p>
              <div className="project-card-footer">
                <div className="flex items-center gap-2 text-muted text-sm">
                  <Users size={13} />
                  {p.members?.length || 0} membre{p.members?.length !== 1 ? 's' : ''}
                </div>
                {p.endDate && (
                  <div className="flex items-center gap-2 text-muted text-sm">
                    <Calendar size={13} />
                    {format(new Date(p.endDate), 'dd MMM yyyy')}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && <ProjectModal categories={categories} onClose={() => setShowModal(false)} onSaved={load} />}
    </div>
  );
};

export default ProjectsPage;
