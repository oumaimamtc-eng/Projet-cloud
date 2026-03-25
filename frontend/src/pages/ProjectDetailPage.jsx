import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, MessageSquare, Trash2, Edit, X, Send, Users, Calendar, Flag } from 'lucide-react';
import { projectService, taskService, chatService } from '../services/api';
import { joinProject, leaveProject, sendMessage, startTyping, stopTyping, getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { format, isPast, isToday, addDays } from 'date-fns';
import toast from 'react-hot-toast';

const TaskCard = ({ task, index, onEdit, onDelete }) => {
  const deadlineClass = task.deadline
    ? isPast(new Date(task.deadline)) && task.status !== 'done' ? 'deadline-overdue'
    : isToday(new Date(task.deadline)) ? 'deadline-soon' : 'deadline-ok'
    : '';

  return (
    <Draggable draggableId={task._id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`task-card ${snapshot.isDragging ? 'dragging' : ''}`}
        >
          <div className="task-title">{task.title}</div>
          <div className="task-meta">
            <span className={`badge badge-${task.priority}`}>
              <Flag size={9} /> {task.priority}
            </span>
            {task.deadline && (
              <span className={`text-sm ${deadlineClass}`} style={{ fontSize: 11 }}>
                <Calendar size={9} style={{ display: 'inline', marginRight: 2 }} />
                {format(new Date(task.deadline), 'dd/MM')}
              </span>
            )}
            {task.comments?.length > 0 && (
              <span className="text-muted" style={{ fontSize: 11, marginLeft: 'auto' }}>
                <MessageSquare size={9} style={{ display: 'inline', marginRight: 2 }} />
                {task.comments.length}
              </span>
            )}
            <div className="task-assignees" style={{ marginLeft: task.comments?.length ? 4 : 'auto' }}>
              {task.assignees?.slice(0, 3).map(a => (
                <div key={a.userId} className="task-avatar" title={a.username}>
                  {a.username?.[0]?.toUpperCase()}
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-2" style={{ marginTop: 8 }}>
            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => onEdit(task)} style={{ padding: '2px 6px', fontSize: 11 }}><Edit size={11} /></button>
            <button className="btn btn-danger btn-sm btn-icon" onClick={() => onDelete(task._id)} style={{ padding: '2px 6px', fontSize: 11 }}><Trash2 size={11} /></button>
          </div>
        </div>
      )}
    </Draggable>
  );
};

const TaskModal = ({ task, projectId, onClose, onSaved, members }) => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    deadline: task?.deadline ? task.deadline.split('T')[0] : '',
    status: task?.status || 'todo',
    assignees: task?.assignees || [],
  });
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState(task?.comments || []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (task) {
        await taskService.update(task._id, { ...form, projectId });
        toast.success('Tâche mise à jour');
      } else {
        await taskService.create({ ...form, projectId });
        toast.success('Tâche créée');
      }
      onSaved();
      onClose();
    } catch {} finally { setLoading(false); }
  };

  const addComment = async () => {
    if (!comment.trim()) return;
    try {
      const { data } = await taskService.addComment(task._id, { content: comment });
      setComments(c => [...c, data.data]);
      setComment('');
    } catch {}
  };

  const toggleAssignee = (member) => {
    setForm(f => {
      const exists = f.assignees.some(a => a.userId === member.userId);
      return {
        ...f,
        assignees: exists
          ? f.assignees.filter(a => a.userId !== member.userId)
          : [...f.assignees, { userId: member.userId, username: member.username }],
      };
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{task ? 'Modifier la Tâche' : 'Nouvelle Tâche'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Titre *</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Priorité</label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  {['low','medium','high','urgent'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="todo">À Faire</option>
                  <option value="in_progress">En Cours</option>
                  <option value="done">Terminé</option>
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input type="date" className="form-input" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigner à</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 80, overflowY: 'auto', padding: 4 }}>
                  {members.map(m => {
                    const assigned = form.assignees.some(a => a.userId === m.userId);
                    return (
                      <button type="button" key={m.userId} onClick={() => toggleAssignee(m)}
                        className={`btn btn-sm ${assigned ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ padding: '3px 10px', fontSize: 12 }}>
                        {m.username}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {task && (
              <div>
                <div className="divider" />
                <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
                  <MessageSquare size={14} style={{ display: 'inline', marginRight: 6 }} />
                  Commentaires ({comments.length})
                </h4>
                <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                  {comments.map(c => (
                    <div key={c._id} style={{ background: 'var(--bg-tertiary)', borderRadius: 8, padding: '8px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>{c.author?.username}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{format(new Date(c.createdAt), 'dd/MM HH:mm')}</span>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{c.content}</p>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-input" placeholder="Ajouter un commentaire..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addComment())} />
                  <button type="button" className="btn btn-primary btn-icon" onClick={addComment}><Send size={14} /></button>
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Sauvegarde...' : task ? 'Mettre à jour' : 'Créer'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [kanban, setKanban]   = useState({ todo: [], in_progress: [], done: [] });
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask]           = useState(null);
  const [showChat, setShowChat]           = useState(false);
  const [messages, setMessages]           = useState([]);
  const [msgInput, setMsgInput]           = useState('');
  const [typingUsers, setTypingUsers]     = useState([]);
  const chatEndRef = useRef(null);
  const typingTimer = useRef(null);

  const loadProject = useCallback(async () => {
    try {
      const [{ data: proj }, { data: tasks }] = await Promise.all([
        projectService.getById(id),
        taskService.getAll({ projectId: id }),
      ]);
      setProject(proj.data);
      setKanban(tasks.kanban);
    } catch { navigate('/projects'); }
    finally { setLoading(false); }
  }, [id, navigate]);

  useEffect(() => {
    loadProject();
    joinProject(id);

    chatService.getMessages(id).then(({ data }) => setMessages(data.data)).catch(() => {});

    const socket = getSocket();
    if (socket) {
      socket.on('new_message', (msg) => setMessages(m => [...m, msg]));
      socket.on('message_deleted', ({ messageId }) => setMessages(m => m.filter(x => x._id !== messageId)));
      socket.on('user_typing', ({ username: u, projectId }) => {
        if (projectId === id && u !== user.username) setTypingUsers(t => [...new Set([...t, u])]);
      });
      socket.on('user_stop_typing', ({ username: u }) => {
        setTypingUsers(t => t.filter(x => x !== u));
      });
    }

    return () => {
      leaveProject(id);
      const s = getSocket();
      if (s) { s.off('new_message'); s.off('message_deleted'); s.off('user_typing'); s.off('user_stop_typing'); }
    };
  }, [id, loadProject, user.username]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination || (source.droppableId === destination.droppableId && source.index === destination.index)) return;

    const srcCol  = source.droppableId;
    const dstCol  = destination.droppableId;
    const srcList = [...kanban[srcCol]];
    const dstList = srcCol === dstCol ? srcList : [...kanban[dstCol]];

    const [moved] = srcList.splice(source.index, 1);
    moved.status = dstCol;
    dstList.splice(destination.index, 0, moved);

    setKanban(prev => ({
      ...prev,
      [srcCol]: srcCol === dstCol ? dstList : srcList,
      [dstCol]: dstList,
    }));

    try {
      await taskService.updateStatus(draggableId, { status: dstCol, order: destination.index });
    } catch {
      loadProject(); 
    }
  };

  const handleSendMessage = () => {
    if (!msgInput.trim()) return;
    sendMessage(id, msgInput);
    setMsgInput('');
    stopTyping(id);
  };

  const handleTyping = (e) => {
    setMsgInput(e.target.value);
    startTyping(id);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => stopTyping(id), 1500);
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm('Supprimer cette tâche?')) return;
    try {
      await taskService.delete(taskId);
      toast.success('Tâche supprimée');
      loadProject();
    } catch {}
  };

  const COLUMNS = [
    { key: 'todo',        label: '📋 À Faire',  color: '#64748b' },
    { key: 'in_progress', label: '⚡ En Cours', color: '#3b82f6' },
    { key: 'done',        label: '✅ Terminé',  color: '#10b981' },
  ];

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="page-header">
        <div>
          <h1>{project?.name}</h1>
          <div className="flex items-center gap-2 mt-4" style={{ marginTop: 6 }}>
            <span className={`badge badge-${project?.status}`}>{project?.status}</span>
            {project?.category && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{project.category.name}</span>}
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <Users size={12} style={{ display: 'inline' }} /> {project?.members?.length} membres
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => setShowChat(v => !v)}>
            <MessageSquare size={16} /> Chat
          </button>
          <button className="btn btn-primary" onClick={() => { setEditTask(null); setShowTaskModal(true); }}>
            <Plus size={16} /> Tâche
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="kanban-board">
              {COLUMNS.map(col => (
                <div className="kanban-column" key={col.key}>
                  <div className="kanban-header">
                    <div className="kanban-header-title" style={{ color: col.color }}>
                      {col.label}
                      <span className="kanban-count">{kanban[col.key]?.length || 0}</span>
                    </div>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditTask(null); setShowTaskModal(true); }}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <Droppable droppableId={col.key}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="kanban-body"
                        style={{ background: snapshot.isDraggingOver ? 'rgba(99,102,241,0.05)' : undefined }}
                      >
                        {kanban[col.key]?.map((task, i) => (
                          <TaskCard
                            key={task._id} task={task} index={i}
                            onEdit={(t) => { setEditTask(t); setShowTaskModal(true); }}
                            onDelete={deleteTask}
                          />
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>
        </div>

        {showChat && (
          <div style={{ width: 320, flexShrink: 0, background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>💬 Chat du Projet</span>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowChat(false)}><X size={14} /></button>
            </div>
            <div className="chat-messages" style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.length === 0 && <div className="empty-state" style={{ padding: 20 }}><p style={{ fontSize: 13 }}>Soyez le premier à écrire!</p></div>}
              {messages.map(msg => {
                const isOwn = msg.sender?.userId === user.id;
                return (
                  <div key={msg._id} className={`chat-message ${isOwn ? 'own' : ''}`}>
                    {!isOwn && <div className="chat-avatar">{msg.sender?.username?.[0]?.toUpperCase()}</div>}
                    <div>
                      {!isOwn && <div className="chat-sender">{msg.sender?.username}</div>}
                      <div className="chat-bubble">{msg.content}</div>
                      <div className="chat-time">{format(new Date(msg.createdAt), 'HH:mm')}</div>
                    </div>
                  </div>
                );
              })}
              {typingUsers.length > 0 && (
                <div className="text-muted text-sm" style={{ fontSize: 12, fontStyle: 'italic' }}>
                  {typingUsers.join(', ')} est en train d'écrire...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-input-bar">
              <input
                className="chat-input"
                placeholder="Message..."
                value={msgInput}
                onChange={handleTyping}
                onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
              />
              <button className="btn btn-primary btn-icon" onClick={handleSendMessage}><Send size={14} /></button>
            </div>
          </div>
        )}
      </div>

      {showTaskModal && (
        <TaskModal
          task={editTask}
          projectId={id}
          members={project?.members || []}
          onClose={() => { setShowTaskModal(false); setEditTask(null); }}
          onSaved={loadProject}
        />
      )}
    </div>
  );
};

export default ProjectDetailPage;
