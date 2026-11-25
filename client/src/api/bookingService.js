import http from "./http.js";

export const createBooking = async (data) => (await http.post("/bookings", data)).data;
export const getMyBookings = async (params = {}) => (await http.get("/bookings/my", { params })).data; // -> { data, pagination }
export const getBooking = async (id) => (await http.get(`/bookings/${id}`)).data;
export const cancelBooking = async (id) => (await http.patch(`/bookings/${id}/cancel`)).data;
