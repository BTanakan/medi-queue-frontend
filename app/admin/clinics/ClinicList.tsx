import type { Summary } from "./clinic";
import Icon from "./Icon";

type Props = {
  clinics: Summary[];
  selected: number;
  pending: boolean;
  query: string;
  setQuery: (value: string) => void;
  select: (id: number) => void;
};

export default function ClinicList({
  clinics,
  selected,
  pending,
  query,
  setQuery,
  select,
}: Props) {
  const visible = clinics.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <aside className="panel">
      <h2>
        คลินิกของฉัน <span className="count">{clinics.length}</span>
      </h2>
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          aria-label="ค้นหาคลินิก"
          placeholder="ค้นหาคลินิก"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="list">
        {visible.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === selected}
            disabled={pending}
            onClick={() => c.id !== selected && select(c.id)}
          >
            <Icon name="clinic" />
            <span>{c.name}</span>
          </button>
        ))}
        {visible.length === 0 && (
          <div className="empty">
            <svg viewBox="0 0 140 100" width="135" aria-hidden="true">
              <circle cx="70" cy="52" r="45" fill="#e5f6f1" />
              <g
                fill="#fff"
                stroke="#298679"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <path d="M16 87h108M39 87V39h62v48M35 39l6-15h58l6 15v4H35z" />
                <path
                  fill="#acdfd3"
                  d="M58 87V60h24v27M70 60v27M44 54h8v12h-8zM88 54h8v12h-8z"
                />
                <circle cx="70" cy="27" r="15" />
                <path strokeWidth="5" d="M70 19v16M62 27h16" />
                <path
                  fill="#92d1b9"
                  d="M29 87V72c-16-2-9-22-4-15 4-13 15 9 4 15M111 87V73c-12-9 1-26 4-14 8-3 8 14-4 14"
                />
              </g>
            </svg>
            <strong>{clinics.length ? "ไม่พบคลินิก" : "ยังไม่มีคลินิก"}</strong>
            <p>
              {clinics.length
                ? "ลองค้นหาด้วยชื่ออื่น"
                : "ยังไม่มีคลินิกที่เป็นสมาชิก"}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
