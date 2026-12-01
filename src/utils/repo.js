// Alamat backend REST API. Atur lewat file .env (lihat .env.example):
// VITE_API_URL=http://localhost:8080/
const raw = import.meta.env.VITE_API_URL || "http://localhost:8080/";
const repo = raw.endsWith("/") ? raw : `${raw}/`;
export default repo;
