// Applies the saved theme (or the system one) before the first paint. A file, not inline, so the CSP can stay strict.
const t = localStorage.getItem("theme");
if (t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
