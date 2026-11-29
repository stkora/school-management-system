import axios from 'axios';
import { API_BASE_URL } from './api';
import { auth } from './firebase';

const apiClient = axios.create({ baseURL: API_BASE_URL });

apiClient.interceptors.request.use(async (config) => {
    const user = auth.currentUser;
    if (user) {
        config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }
    return config;
});

export default apiClient;
