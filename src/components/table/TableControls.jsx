import { useEffect, useMemo, useState } from "react";

/* =========================================================
   Kotak pencarian + pagination sederhana untuk tabel biasa
   (<table>, bukan react-data-table-component).
   Dipakai di halaman yang sebelumnya tidak punya keduanya:
   Penilaian, Absensi Harian, Hari Libur, dan Pembayaran.
========================================================= */

export function SearchInput({ value, onChange, placeholder = "Cari..." }) {
  return (
    <div className="relative w-full sm:w-72">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-sky-900"
      />
    </div>
  );
}

export function Pager({ page, totalPages, total, perPage, onChange }) {
  if (total === 0) return null;
  const awal = (page - 1) * perPage + 1;
  const akhir = Math.min(page * perPage, total);

  return (
    <div className="mt-3 flex flex-col items-center justify-between gap-2 text-sm text-slate-600 dark:text-slate-300 sm:flex-row">
      <span>
        Menampilkan {awal}-{akhir} dari {total} data
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Sebelumnya
        </button>
        <span className="px-2 py-1.5">
          Halaman {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}

/**
 * Pencarian + pagination sisi klien untuk tabel biasa.
 * - items: seluruh data (tidak diubah, hanya ditampilkan sebagian)
 * - cocok(item, kataKunciLowerCase): fungsi pencocokan pencarian
 * - perPage: baris per halaman
 * Mengembalikan { items: data halaman ini, search, setSearch, page, setPage, totalPages, total }
 */
export function useTableSearchPagination(items, cocok, perPage = 10) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const difilter = useMemo(() => {
    const kata = search.trim().toLowerCase();
    if (!kata) return items;
    return items.filter((item) => cocok(item, kata));
  }, [items, search, cocok]);

  const totalPages = Math.max(1, Math.ceil(difilter.length / perPage));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const halaman = useMemo(
    () => difilter.slice((page - 1) * perPage, page * perPage),
    [difilter, page, perPage],
  );

  const gantiSearch = (nilai) => {
    setSearch(nilai);
    setPage(1);
  };

  return {
    items: halaman,
    search,
    setSearch: gantiSearch,
    page,
    setPage,
    totalPages,
    total: difilter.length,
    perPage,
  };
}
