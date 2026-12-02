import axios from 'axios';
import Swal from 'sweetalert2';

const instance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
    // Add any other headers required by your API
  },
});

instance.interceptors.request.use(
  (config) => {
    // Add your authorization token or other authentication logic here
    // Example using a JWT token stored in localStorage:
    const token = localStorage.getItem('jwtToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// SV-017: the backend refuses changes to scheme rules / incentive parameters when the user's role lacks that
// screen's permission (403, errorCode CONFIG_EDIT_DENIED). Screens handle errors differently, so say it once here.
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error?.response?.data;
    if (error?.response?.status === 403 && data?.errorCode === 'CONFIG_EDIT_DENIED') {
      const text = data?.errorMessages?.[0]?.message?.[0]?.message || 'Your role is not permitted to make this change.';
      Swal.fire({ icon: 'warning', title: 'Not permitted', text });
    }
    return Promise.reject(error);
  }
);

// TODO Refresh Token Code
/*
const instance = axios.create({
    baseURL: '',
    headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
    },
});

instance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            // Use refresh token to get a new access token
            try {
                const response = await instance.post('/auth/refresh', { refreshToken: 'your_refresh_token' });
                const newAccessToken = response.data.accessToken;

                // Update the original request with the new access token
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

                // Retry the original request
                return axios(originalRequest);
            } catch (refreshError) {
                // Handle refresh error, e.g., redirect to login page
                console.error('Token refresh failed:', refreshError);
                // Logout the user or redirect to login page
            }
        }

        return Promise.reject(error);
    }
);
*/

export default instance;
