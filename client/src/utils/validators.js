// Client-side checks give instant feedback. The SERVER repeats every check, because users can bypass the browser.
export const EMAIL_RE = /^\S+@\S+\.\S+$/;

export const validateName = (v) => (v.trim().length < 2 ? "Name must be at least 2 characters" : v.trim().length > 80 ? "Name is too long" : "");
export const validateEmail = (v) => (!v.trim() ? "Email is required" : !EMAIL_RE.test(v.trim()) ? "Please enter a valid email address" : "");
export const validatePassword = (v) =>
  v.length < 8 ? "Password must be at least 8 characters" : !/[A-Za-z]/.test(v) ? "Password must contain a letter" : !/\d/.test(v) ? "Password must contain a number" : "";

// Runs { field: validatorFn } against the form values; returns { field: errorMessage } (only for failing fields)
export const runValidators = (values, rules) =>
  Object.fromEntries(Object.entries(rules).map(([k, fn]) => [k, fn(values[k] ?? "", values)]).filter(([, msg]) => msg));
