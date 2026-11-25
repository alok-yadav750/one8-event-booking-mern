import http from "./http.js";

// params: { search, category, sort, page, limit, upcoming } -> { data: [...], pagination: {...} }
export const listEvents = async (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null));
  return (await http.get("/events", { params: clean })).data;
};
export const getEvent = async (id) => (await http.get(`/events/${id}`)).data;
// Admin only (the server checks the role, hiding buttons in React is just for looks)
export const createEvent = async (data) => (await http.post("/events", data)).data;
export const updateEvent = async (id, data) => (await http.put(`/events/${id}`, data)).data;
export const deleteEvent = async (id) => (await http.delete(`/events/${id}`)).data;
