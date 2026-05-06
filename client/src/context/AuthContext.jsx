import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';

const AuthContext = createContext();

const API_URL = `${API_BASE_URL}/api/auth`;

// Add request interceptor to include token in every request
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    console.log('AuthContext: Token from localStorage:', token ? 'FOUND' : 'NOT FOUND');
    console.log('AuthContext: User from localStorage:', savedUser ? 'FOUND' : 'NOT FOUND');
    
    if (token && savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        // Include token in user object for SocketContext
        setUser({ ...userData, token });
        console.log('AuthContext: User restored:', userData.username);
      } catch (e) {
        console.error('AuthContext: Failed to parse saved user', e);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      }
    } else {
      console.log('AuthContext: No saved credentials found');
      setUser(null);
    }
    setLoading(false);
  }, []);

  const register = async (username, email, password) => {
    const res = await axios.post(`${API_URL}/register`, { username, email, password });
    if (res.data.token) {
      const token = res.data.token;
      const userData = {
        _id: res.data._id,
        username: res.data.username,
        email: res.data.email,
        avatar: res.data.avatar,
        token
      };
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
    }
    return res.data;
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API_URL}/login`, { email, password });
    if (res.data.token) {
      const token = res.data.token;
      const userData = {
        _id: res.data._id,
        username: res.data.username,
        email: res.data.email,
        avatar: res.data.avatar,
        token
      };
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      
      setUser(userData);
    }
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
