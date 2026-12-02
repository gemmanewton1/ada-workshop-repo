import axios from "axios";

// In production the frontend and API share an origin, so /api is proxied by
// Vercel. Locally, create-react-app's "proxy" setting forwards /api to :8080.
// Set REACT_APP_API_URL only when pointing at a separate backend deployment.
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "/api",
});

// Customers API
export const fetchCustomers = () => api.get('/customers');
export const fetchCustomerById = (id) => api.get(`/customers/${id}`);
export const addCustomer = (payload) => api.post('/customers', payload);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Products API
export const fetchProducts = () => api.get('/products');
export const fetchProductById = (id) => api.get(`/products/${id}`);
export const addProduct = (payload) => api.post('/products', payload);
export const deleteProduct = (id) => api.delete(`/products/${id}`);