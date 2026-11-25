import { useEffect, useState } from "react";
import { useDebounce } from "../hooks/index.js";
import { CATEGORY_ICONS } from "../utils/format.js";

const CATEGORIES = ["Music", "Sports", "Shopping"];
const SORTS = [
  { value: "date", label: "Date: soonest first" },
  { value: "-date", label: "Date: latest first" },
  { value: "price", label: "Price: low to high" },
  { value: "-price", label: "Price: high to low" },
  { value: "newest", label: "Recently added" },
];

// A "controlled" component: the parent (Home) owns the values and we report changes via callbacks.
export default function EventFilters({ search, category, sort, onSearch, onCategory, onSort }) {
  const [text, setText] = useState(search);
  const debounced = useDebounce(text, 400);

  useEffect(() => setText(search), [search]); // keep the box in sync if the URL changes (back button, footer links)
  useEffect(() => { if (debounced.trim() !== search) onSearch(debounced.trim()); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="filters">
      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); onSearch(text.trim()); }}>
        <label htmlFor="searchInput" className="sr-only">Search events by name</label>
        <input id="searchInput" type="search" placeholder="Search events by name..." value={text} maxLength={100} onChange={(e) => setText(e.target.value)} />
        <button className="btn" type="submit">Search</button>
      </form>

      <div className="filter-row">
        <div className="chips" role="group" aria-label="Filter by category">
          <button className={`chip ${category === "" ? "selected" : ""}`} aria-pressed={category === ""} onClick={() => onCategory("")}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} className={`chip ${category === c ? "selected" : ""}`} aria-pressed={category === c} onClick={() => onCategory(category === c ? "" : c)}>
              {CATEGORY_ICONS[c]} {c}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="sortSelect" className="sr-only">Sort events</label>
          <select id="sortSelect" value={sort} onChange={(e) => onSort(e.target.value)} style={{ width: "auto" }}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
