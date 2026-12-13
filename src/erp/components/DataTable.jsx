import { useState } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import { exportCsv } from "../utils/format";
import EmptyState from "./EmptyState";
export default function DataTable({
  rows,
  columns,
  actions,
  name = "records",
  filterKey = "status",
  defaultSort,
}) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(""),
    [sort, setSort] = useState(
      defaultSort || { key: columns[0]?.key, asc: true },
    ),
    [columnFilters, setColumnFilters] = useState({}),
    [showFilters, setShowFilters] = useState(false),
    [page, setPage] = useState(1);
  const value = (row, col) => (col.value ? col.value(row) : row[col.key]);
  const filtered = rows
    .filter(
      (row) =>
        (!filter || String(row[filterKey]) === filter) &&
        columns.every(
          (col) =>
            !columnFilters[col.key] ||
            String(value(row, col) ?? "")
              .toLowerCase()
              .includes(columnFilters[col.key].toLowerCase()),
        ) &&
        columns.some((col) =>
          String(value(row, col) ?? "")
            .toLowerCase()
            .includes(search.toLowerCase()),
        ),
    )
    .sort((a, b) => {
      const col = columns.find((c) => c.key === sort.key) || columns[0];
      const av = value(a, col),
        bv = value(b, col);
      return (
        (typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av ?? "").localeCompare(String(bv ?? ""))) *
        (sort.asc ? 1 : -1)
      );
    });
  const pages = Math.max(1, Math.ceil(filtered.length / 8)),
    current = Math.min(page, pages);
  return (
    <div className="erp-table-card">
      <div className="erp-table-toolbar">
        <label className="erp-search">
          <Search size={18} />
          <input
            aria-label={"Search " + name}
            placeholder={"Search " + name + "…"}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button
          className="button secondary"
          aria-expanded={showFilters}
          onClick={() => setShowFilters(!showFilters)}
        >
          Column filters
        </button>
        {filterKey && (
          <select
            aria-label={"Filter " + filterKey}
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              All {filterKey.replace(/([A-Z])/g, " $1").toLowerCase()}
            </option>
            {[...new Set(rows.map((x) => x[filterKey]).filter(Boolean))]
              .sort()
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
        )}
        <button
          className="button secondary"
          disabled={!filtered.length}
          onClick={() =>
            exportCsv(
              name,
              filtered.map((row) =>
                Object.fromEntries(
                  columns.map((col) => [col.label, value(row, col)]),
                ),
              ),
            )
          }
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>
      {showFilters && (
        <div className="erp-column-filters">
          {columns.map((col) => (
            <label key={col.key}>
              {col.label}
              <input
                aria-label={"Filter column " + col.label}
                value={columnFilters[col.key] || ""}
                onChange={(e) => {
                  setColumnFilters({
                    ...columnFilters,
                    [col.key]: e.target.value,
                  });
                  setPage(1);
                }}
                placeholder="Any value"
              />
            </label>
          ))}
          <button
            className="button secondary"
            onClick={() => setColumnFilters({})}
          >
            Clear column filters
          </button>
        </div>
      )}
      {filtered.length ? (
        <div className="erp-table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    aria-sort={
                      sort.key === col.key
                        ? sort.asc
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() =>
                        setSort({
                          key: col.key,
                          asc: sort.key === col.key ? !sort.asc : true,
                        })
                      }
                    >
                      {col.label}
                      <ArrowUpDown size={13} />
                    </button>
                  </th>
                ))}
                {actions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.slice((current - 1) * 8, current * 8).map((row) => (
                <tr key={row.id}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : (value(row, col) ?? "—")}
                    </td>
                  ))}
                  {actions && (
                    <td>
                      <div className="erp-row-actions">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState />
      )}
      <div className="erp-pagination">
        <span>
          {filtered.length} records · Page {current} of {pages}
        </span>
        <div className="row">
          <button
            className="icon-button"
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            className="icon-button"
            disabled={current === pages}
            aria-label="Next page"
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
