import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Les mots de passe ne correspondent pas'); return; }
    if (form.password.length < 6) { setError('Le mot de passe doit avoir au moins 6 caractères'); return; }
    setLoading(true);
    try {
      await register({ username: form.username, email: form.email, password: form.password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'inscription');
    } finally { setLoading(false); }
  };

  const onChange = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>TaskFlow</h1>
          <p>Créer votre compte</p>
        </div>
        {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: 'var(--danger)', fontSize: 14, marginBottom: 16 }}>{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          {[
            { label: "Nom d'utilisateur", field: 'username', type: 'text', placeholder: 'johndoe' },
            { label: 'Email', field: 'email', type: 'email', placeholder: 'john@example.com' },
            { label: 'Mot de passe', field: 'password', type: 'password', placeholder: '••••••••' },
            { label: 'Confirmer le mot de passe', field: 'confirmPassword', type: 'password', placeholder: '••••••••' },
          ].map(({ label, field, type, placeholder }) => (
            <div className="form-group" key={field}>
              <label className="form-label">{label}</label>
              <input className="form-input" type={type} placeholder={placeholder} value={form[field]} onChange={onChange(field)} required />
            </div>
          ))}
          <button className="btn btn-primary btn-lg w-full" type="submit" disabled={loading} style={{ justifyContent: 'center', marginTop: 8 }}>
            <UserPlus size={16} />
            {loading ? 'Création...' : 'Créer le compte'}
          </button>
        </form>
        <p className="auth-footer">Déjà un compte? <Link to="/login">Se connecter</Link></p>
      </div>
    </div>
  );
};

export default RegisterPage;
