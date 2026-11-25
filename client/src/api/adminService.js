import http from "./http.js";

const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined));

export const getStats = async () => (await http.get("/admin/stats")).data;
export const getAllBookings = async (params = {}) => (await http.get("/admin/bookings", { params: clean(params) })).data;
export const updateBooking = async (id, data) => (await http.patch(`/admin/bookings/${id}/status`, data)).data;
export const getUsers = async (params = {}) => (await http.get("/admin/users", { params })).data;
export const getMessages = async (params = {}) => (await http.get("/admin/messages", { params })).data;
export const markMessageRead = async (id) => (await http.patch(`/admin/messages/${id}/read`)).data;
