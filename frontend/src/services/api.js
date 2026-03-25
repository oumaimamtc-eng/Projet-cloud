import axios from 'axios';
import toast from 'react-hot-toast';

const BASE = process.env.REACT_APP_API_URL || '';

const createInstance = (baseURL) => {
  const instance = axios.create({ baseURL, timeout: 10000 });

  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('accessToken');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;

      if (error.response?.status === 401 && !original._retry) {
        original._retry = true;
        try {
          const refreshToken = localStorage.getItem('refreshToken');
          if (!refreshToken) throw new Error('No refresh token');

          const { data } = await axios.post(`${BASE}/api/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.data.accessToken);
          localStorage.setItem('refreshToken', data.data.refreshToken);
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return instance(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
          return Promise.reject(error);
        }
      }

      const message = error.response?.data?.message || 'Something went wrong';
      if (error.response?.status !== 401) {
        toast.error(message);
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

export const authAPI    = createInstance(`${BASE}/api/auth`);
export const userAPI    = createInstance(`${BASE}/api/users`);
export const projectAPI = createInstance(`${BASE}/api/projects`);
export const categoryAPI= createInstance(`${BASE}/api/categories`);
export const taskAPI    = createInstance(`${BASE}/api/tasks`);
export const chatAPI    = createInstance(`${BASE}/api/chat`);

export const authService = {
  register:  (data) => authAPI.post('/register', data),
  login:     (data) => authAPI.post('/login', data),
  logout:    (data) => authAPI.post('/logout', data),
  refresh:   (data) => authAPI.post('/refresh', data),
  getMe:     ()     => authAPI.get('/me'),
};

export const userService = {
  getAll:          (params) => userAPI.get('/', { params }),
  getById:         (id)     => userAPI.get(`/${id}`),
  update:          (id, d)  => userAPI.put(`/${id}`, d),
  delete:          (id)     => userAPI.delete(`/${id}`),
  block:           (id)     => userAPI.patch(`/${id}/block`),
  unblock:         (id)     => userAPI.patch(`/${id}/unblock`),
  changePassword:  (id, d)  => userAPI.put(`/${id}/change-password`, d),
};

export const projectService = {
  getAll:       (params) => projectAPI.get('/', { params }),
  getById:      (id)     => projectAPI.get(`/${id}`),
  create:       (data)   => projectAPI.post('/', data),
  update:       (id, d)  => projectAPI.put(`/${id}`, d),
  delete:       (id)     => projectAPI.delete(`/${id}`),
  addMember:    (id, d)  => projectAPI.post(`/${id}/members`, d),
  removeMember: (id, uid)=> projectAPI.delete(`/${id}/members/${uid}`),
  getStats:     ()       => projectAPI.get('/stats'),
};

export const categoryService = {
  getAll:   ()       => categoryAPI.get('/'),
  create:   (data)   => categoryAPI.post('/', data),
  update:   (id, d)  => categoryAPI.put(`/${id}`, d),
  delete:   (id)     => categoryAPI.delete(`/${id}`),
};

export const taskService = {
  getAll:       (params) => taskAPI.get('/', { params }),
  getById:      (id)     => taskAPI.get(`/${id}`),
  create:       (data)   => taskAPI.post('/', data),
  update:       (id, d)  => taskAPI.put(`/${id}`, d),
  updateStatus: (id, d)  => taskAPI.patch(`/${id}/status`, d),
  delete:       (id)     => taskAPI.delete(`/${id}`),
  addComment:   (id, d)  => taskAPI.post(`/${id}/comments`, d),
  deleteComment:(id, cid)=> taskAPI.delete(`/${id}/comments/${cid}`),
  getStats:     (params) => taskAPI.get('/stats', { params }),
};

export const chatService = {
  getMessages:      (projectId, params) => chatAPI.get(`/messages/${projectId}`, { params }),
  deleteMessage:    (id)                => chatAPI.delete(`/messages/${id}`),
  getNotifications: (params)            => chatAPI.get('/notifications', { params }),
  markRead:         (id)                => chatAPI.patch(`/notifications/${id}/read`),
  markAllRead:      ()                  => chatAPI.patch('/notifications/read-all'),
};
