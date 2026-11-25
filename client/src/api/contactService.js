import http from "./http.js";

export const sendMessage = async (data) => (await http.post("/contact", data)).data;
