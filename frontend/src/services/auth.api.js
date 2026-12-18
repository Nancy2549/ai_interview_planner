import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  withCredentials: true,
});

export async function register({username, email, password}) {
  try {
    const response = await api.post(
      "/api/auth/register",
      { username, email, password },
      { withCredentials: true }
    );
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Registration failed");
  }
}

export async function login({email, password}) {
  try {
    const response = await api.post(
      "/api/auth/login",
      { email, password },
      { withCredentials: true }
    );
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Login failed");
  }
}

export async function logout() {
  try {
    const response = await api.get("/api/auth/logout");
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Logout failed");
  }
}

export async function getMe(){
    try{
        const response = await api.get("/api/auth/get-me");
        return response.data;
    } catch (error) {
        console.log(error)
    }
}
