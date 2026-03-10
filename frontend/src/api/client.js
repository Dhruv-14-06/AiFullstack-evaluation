import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
    baseURL: 'http://localhost:8000/api',
});

// Request interceptor for JWT
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor for auth errors
api.interceptors.response.use(
    (response) => {
        // You could optionally show success toasts here for specific HTTP methods like POST/PUT/DELETE
        return response;
    },
    (error) => {
        const status = error.response?.status;
        const errorMessage = error.response?.data?.detail || error.message || "An unexpected error occurred.";

        if (status === 401) {
            localStorage.removeItem('token');
            // Only redirect if not on login/signup
            if (!window.location.pathname.includes('login') && !window.location.pathname.includes('signup')) {
                window.location.href = '/login';
            }
            toast.error("Session expired or unauthorized. Please log in again.");
        } else {
            toast.error(errorMessage);
        }

        return Promise.reject(error);
    }
);

export default api;
