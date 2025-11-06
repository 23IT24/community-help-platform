const API_URL = '/api';

const api = {
  async call(endpoint, options = {}) {
    const token = sessionStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  // Authentication
  login: (credentials) => api.call('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),

  signup: (userData) => api.call('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),

  // Providers
  getProviders: (searchTerm = '') => api.call(`/providers?search=${searchTerm}`),

  // Users
  updateProfile: (updates) => api.call('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),

  // Requests
  createRequest: (requestData) => api.call('/requests', {
    method: 'POST',
    body: JSON.stringify(requestData),
  }),

  getRequests: () => api.call('/requests'),

  updateRequest: (id, updates) => api.call(`/requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),

  // Chats
  getMessages: (requestId) => api.call(`/chats/${requestId}`),

  sendMessage: (requestId, message) => api.call('/chats/message', {
    method: 'POST',
    body: JSON.stringify({ requestId, message }),
  }),

  // Ratings
  createRating: (ratingData) => api.call('/ratings', {
    method: 'POST',
    body: JSON.stringify(ratingData),
  }),

  getProviderRatings: (username) => api.call(`/ratings/${username}`),
};

export default api;