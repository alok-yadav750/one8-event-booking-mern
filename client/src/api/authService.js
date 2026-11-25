import http from "./http.js";

export const register = async (data) => (await http.post("/auth/register", data)).data; // -> { token, user }
export const login = async (data) => (await http.post("/auth/login", data)).data; // -> { token, user }
export const getMe = async () => (await http.get("/auth/me")).data.user;
export const updateProfile = async (data) => (await http.put("/auth/me", data)).data.user;
