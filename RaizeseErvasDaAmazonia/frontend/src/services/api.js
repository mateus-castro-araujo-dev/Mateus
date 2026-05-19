import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/auth/refresh/', { refresh })
          localStorage.setItem('access_token', data.access)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post('/auth/login/', data),
  register: (data) => api.post('/auth/register/', data),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  forgotPassword: (email) => api.post('/auth/forgot-password/', { email }),
  resetPassword: (data) => api.post('/auth/reset-password/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
}

// ── Products ─────────────────────────────────────────────────────────────────
export const productsAPI = {
  list: (params) => api.get('/products/', { params }),
  detail: (slug) => api.get(`/products/${slug}/`),
  featured: () => api.get('/products/featured/'),
  bestsellers: () => api.get('/products/bestsellers/'),
  review: (id, data) => api.post(`/products/${id}/review/`, data),
}

// ── Categories ───────────────────────────────────────────────────────────────
export const categoriesAPI = {
  list: () => api.get('/categories/'),
}

// ── Cart ─────────────────────────────────────────────────────────────────────
export const cartAPI = {
  get: () => api.get('/cart/'),
  add: (product_id, quantity = 1) => api.post('/cart/add/', { product_id, quantity }),
  update: (item_id, quantity) => api.patch(`/cart/update/${item_id}/`, { quantity }),
  remove: (item_id) => api.delete(`/cart/remove/${item_id}/`),
  clear: () => api.delete('/cart/clear/'),
}

// ── Orders ───────────────────────────────────────────────────────────────────
export const ordersAPI = {
  list: () => api.get('/orders/'),
  detail: (id) => api.get(`/orders/${id}/`),
  checkout: (data) => api.post('/checkout/', data),
  cancel: (id) => api.post(`/orders/${id}/cancel/`),
}

// ── Addresses ────────────────────────────────────────────────────────────────
export const addressesAPI = {
  list: () => api.get('/addresses/'),
  create: (data) => api.post('/addresses/', data),
  update: (id, data) => api.put(`/addresses/${id}/`, data),
  delete: (id) => api.delete(`/addresses/${id}/`),
  setDefault: (id) => api.post(`/addresses/${id}/set_default/`),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard/'),
  finances: (period, store) => api.get('/admin/finances/', { params: { period, ...(store && { store }) } }),

  // Products
  createProduct: (data) => api.post('/products/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateProduct: (id, data) => api.patch(`/products/${id}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteProduct: (id) => api.delete(`/products/${id}/`),

  // Categories
  createCategory: (data) => api.post('/categories/', data),
  updateCategory: (id, data) => api.patch(`/categories/${id}/`, data),
  deleteCategory: (id) => api.delete(`/categories/${id}/`),

  // Orders
  orders: (params) => api.get('/admin/orders/', { params }),
  updateOrderStatus: (id, status, tracking_code) =>
    api.patch(`/admin/orders/${id}/update_status/`, { status, tracking_code }),

  // Deliveries
  deliveries: (params) => api.get('/admin/deliveries/', { params }),
  updateDelivery: (id, data) => api.patch(`/admin/deliveries/${id}/`, data),

  // Customers
  customers: (params) => api.get('/admin/users/', { params }),
  toggleCustomer: (id) => api.patch(`/admin/users/${id}/toggle_active/`),
}
