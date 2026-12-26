import axios from 'axios';

import router from '@/router';
import authStore from '@/store/auth';

window.axios = axios;

axios.defaults.baseURL = import.meta.env.VITE_API_URL;
// axios.defaults.withCredentials = true;
// axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
axios.interceptors.request.use(
  (config) => {
    if (authStore.token && config.url != '/login') {
      config.headers['Authorization'] = `Bearer ${authStore.token}`;
    }
    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
axios.interceptors.response.use(
  (response) => {
    if (response.data.status === 'error') {
      return Promise.reject(response.data.message);
    } else if (response.data && response.data.message == 'Unauthenticated.') {
      authStore.clearToken();
      router.push({ name: 'login' });
    }
    return response;
  },
  (error) => {
    if (!error.response) {
      return Promise.reject('Koneksi gagal.');
    } else if (error.response.status === 401) {
      authStore.clearToken();
      if (router.currentRoute.name != 'login') router.push({ name: 'login' });
      return Promise.reject(error.response.data.message || error);
    } else if (error.response.data && error.response.data.message) {
      return Promise.reject(error.response.data.message);
    }
    return Promise.reject(error);
  }
);

export const register = async (data) => {
  try {
    const res = await axios.post('auth/register', data);
    authStore.setToken(res.data.token);
  } catch (e) {
    throw e;
  }
};

export const login = async ({ login, password }) => {
  try {
    const res = await axios.post('auth/login', { login, password });
    authStore.setToken(res.data.token);
  } catch (e) {
    throw e;
  }
};

export const logout = async () => {
  try {
    await axios.post('auth/logout');
    authStore.clearToken();
  } catch (e) {
    throw e;
  }
};

export const getOnlineStatus = async () => {
  try {
    const { data } = await axios.get('online-status');
    return data;
  } catch (e) {
    throw e;
  }
};

export const forgotPassword = async (email) => {
  try {
    const { data } = await axios.post('auth/forgot-password', { email });
    return data;
  } catch (e) {
    throw e;
  }
};

export const resetPassword = async ({
  email,
  token,
  password,
  password_confirmation,
}) => {
  try {
    const { data } = await axios.post('auth/reset-password', {
      email,
      token,
      password,
      password_confirmation,
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const getUser = async () => {
  try {
    const { data } = await axios.get('me');
    authStore.user = data.data;
  } catch (e) {
    throw e;
  }
};

export const getProfile = async () => {
  try {
    const { data } = await axios.get('me/profile');
    return data;
  } catch (e) {
    throw e;
  }
};

export const getMyCertificate = async () => {
  try {
    const { data } = await axios.get('me/certificate');
    return data;
  } catch (e) {
    throw e;
  }
};

export const updateProfile = async (profile) => {
  try {
    const { data } = await axios.put('me/profile', profile);
    return data;
  } catch (e) {
    throw e;
  }
};

export const uploadAvatar = async (file) => {
  try {
    const formData = new FormData();
    formData.append('avatar', file);
    const { data } = await axios.post('me/avatar', formData);
    return data;
  } catch (e) {
    throw e;
  }
};

export const deleteAvatar = async () => {
  try {
    const { data } = await axios.delete('me/avatar');
    return data;
  } catch (e) {
    throw e;
  }
};

export const listForumPosts = async ({ page = 1 }) => {
  try {
    const { data } = await axios.get('forum-posts', {
      params: { page },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const storeForumPost = async ({ message }) => {
  try {
    const { data } = await axios.post('forum-posts', { message });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listMyMaterials = async ({
  page = 1,
  week = null,
  part_number = null,
  chapter_number = null,
}) => {
  try {
    const { data } = await axios.get('me/materials', {
      params: { page, week, part_number, chapter_number },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const getMyMaterial = async (id) => {
  try {
    const { data } = await axios.get(`me/materials/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};

export const updateMyMaterial = async (id) => {
  try {
    const { data } = await axios.put(`me/materials/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};

export const getReports = async ({ mode = 'weekly', number }) => {
  try {
    const { data } = await axios.post('me/group/report', { mode, number });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listAnnouncements = async (page = 1) => {
  try {
    const { data } = await axios.get('announcements', { params: { page } });
    return data;
  } catch (e) {
    throw e;
  }
};

export const getAnnouncement = async (id) => {
  try {
    const { data } = await axios.get(`announcements/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};

export const listMyQuizzes = async ({ page = 1, week = null, perPage }) => {
  try {
    const { data } = await axios.get('me/quizzes', {
      params: { page, week, per_page: perPage },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

// Every row across all pages, in list order (the quiz/evaluation page stepper needs them all),
// plus the id the backend picks for the bare route to open.
const listAllPages = async (listPage) => {
  const items = [];
  let currentId = null;
  let page = 1;
  let lastPage = 1;
  do {
    const res = await listPage({ page, perPage: 500 }); // the backend's per_page cap: one request in practice
    items.push(...(res.data?.data || []));
    currentId = res.current_id ?? null;
    lastPage = res.data?.last_page || 1;
    page++;
  } while (page <= lastPage);
  return { items, currentId };
};

export const listAllMyQuizzes = () => listAllPages(listMyQuizzes);

export const getMyQuiz = async (id) => {
  try {
    const { data } = await axios.get(`me/quizzes/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};

/** Saves the answers so far; updateMyQuiz submits them. */
export const saveMyQuizAnswers = async (id, answers) => {
  try {
    const { data } = await axios.put(`me/quizzes/${id}/answers`, { answers });
    return data;
  } catch (e) {
    throw e;
  }
};

export const updateMyQuiz = async (id, answers) => {
  try {
    const { data } = await axios.put(`me/quizzes/${id}`, { answers });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listMyEvaluations = async ({ page = 1, week = null, perPage }) => {
  try {
    const { data } = await axios.get('me/evaluations', {
      params: { page, week, per_page: perPage },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listAllMyEvaluations = () => listAllPages(listMyEvaluations);

export const getMyEvaluation = async (id) => {
  try {
    const { data } = await axios.get(`me/evaluations/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};

/** Saves the answers so far; updateMyEvaluation submits them. */
export const saveMyEvaluationAnswers = async (id, answers) => {
  try {
    const { data } = await axios.put(`me/evaluations/${id}/answers`, { answers });
    return data;
  } catch (e) {
    throw e;
  }
};

export const updateMyEvaluation = async (id, answers) => {
  try {
    const { data } = await axios.put(`me/evaluations/${id}`, { answers });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listMyLatePermissions = async ({ page = 1 } = {}) => {
  try {
    const { data } = await axios.get('me/late-permissions', {
      params: { page },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const requestLatePermission = async ({ type, id, reason }) => {
  try {
    const { data } = await axios.post('me/late-permissions', {
      type,
      id,
      reason,
    });
    return data;
  } catch (e) {
    throw e;
  }
};

let chaptersCache = null;

export const listQuranChapters = async (forceRefresh = false) => {
  if (!forceRefresh && chaptersCache) {
    return chaptersCache;
  }

  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const stored = sessionStorage.getItem('quran_chapters_cache');
      if (stored) {
        chaptersCache = JSON.parse(stored);
        return chaptersCache;
      }
    } catch (_) {}
  }

  try {
    const { data } = await axios.get('quran');
    if (data && data.success) {
      chaptersCache = data;
      try {
        sessionStorage.setItem('quran_chapters_cache', JSON.stringify(data));
      } catch (_) {}
    }
    return data;
  } catch (e) {
    if (chaptersCache) return chaptersCache;
    throw e;
  }
};

export const getQuranChapterVerses = async (chapter, page = 1) => {
  try {
    const { data } = await axios.get(`quran/${chapter}`, {
      params: { page },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const searchQuran = async ({ q, page = 1 }) => {
  try {
    const { data } = await axios.get('quran/search', {
      params: { q, page },
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const listFaqs = async (params = {}) => {
  try {
    const { data } = await axios.get('faqs', {
      params,
    });
    return data;
  } catch (e) {
    throw e;
  }
};

export const getFaq = async (id) => {
  try {
    const { data } = await axios.get(`faqs/${id}`);
    return data;
  } catch (e) {
    throw e;
  }
};


