import { days, type Shift } from "./model";

export default function Hours({
  shifts,
  set,
}: {
  shifts: Shift[];
  set: (value: Shift[]) => void;
}) {
  return (
    <section>
      <h2>ตารางตรวจและเวลาพัก</h2>
      <p>
        เพิ่มได้หลายช่วงต่อวัน วันที่ไม่มีช่วงตรวจถือเป็นวันหยุดประจำสัปดาห์
      </p>
      {shifts.map((s, i) => {
        const edit = (change: Partial<Shift>) =>
          set(shifts.map((v, j) => (i === j ? { ...v, ...change } : v)));
        return (
          <div className="shift" key={i}>
            <div className="docFields">
              <label>
                วัน
                <select
                  value={s.day_of_week}
                  onChange={(e) => edit({ day_of_week: +e.target.value })}
                >
                  {days.map((d, j) => (
                    <option key={d} value={j + 1}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                เริ่มตรวจ
                <input
                  required
                  type="time"
                  value={s.start_time}
                  onChange={(e) => edit({ start_time: e.target.value })}
                />
              </label>
              <label>
                สิ้นสุด
                <input
                  required
                  type="time"
                  value={s.end_time}
                  onChange={(e) => edit({ end_time: e.target.value })}
                />
              </label>
              <label>
                นาทีต่อคิว
                <input
                  required
                  type="number"
                  min="1"
                  max="1440"
                  value={s.slot_duration || ""}
                  onChange={(e) => edit({ slot_duration: +e.target.value })}
                />
              </label>
            </div>
            {s.breaks.map((b, j) => {
              const change = (patch: Partial<typeof b>) =>
                edit({
                  breaks: s.breaks.map((v, k) =>
                    j === k ? { ...v, ...patch } : v,
                  ),
                });
              return (
                <div key={j} className="docFields rest">
                  <label>
                    เริ่มพัก
                    <input
                      required
                      type="time"
                      value={b.start_time}
                      onChange={(e) => change({ start_time: e.target.value })}
                    />
                  </label>
                  <label>
                    สิ้นสุดพัก
                    <input
                      required
                      type="time"
                      value={b.end_time}
                      onChange={(e) => change({ end_time: e.target.value })}
                    />
                  </label>
                  <label>
                    เหตุผล
                    <input
                      value={b.reason ?? ""}
                      onChange={(e) => change({ reason: e.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      edit({ breaks: s.breaks.filter((_, k) => j !== k) })
                    }
                  >
                    ลบเวลาพัก
                  </button>
                </div>
              );
            })}
            <div className="docBar">
              <label>
                <input
                  type="checkbox"
                  checked={s.is_active}
                  onChange={(e) => edit({ is_active: e.target.checked })}
                />{" "}
                เปิดช่วงตรวจ
              </label>
              <button
                type="button"
                onClick={() =>
                  edit({
                    breaks: [
                      ...s.breaks,
                      { start_time: "12:00", end_time: "13:00", reason: "" },
                    ],
                  })
                }
              >
                ＋ เวลาพัก
              </button>
              <button
                type="button"
                onClick={() => set(shifts.filter((_, j) => i !== j))}
              >
                ลบช่วงตรวจ
              </button>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() =>
          set([
            ...shifts,
            {
              day_of_week:
                days.findIndex(
                  (_, i) => !shifts.some((s) => s.day_of_week === i + 1),
                ) + 1 || 1,
              start_time: "09:00",
              end_time: "17:00",
              slot_duration: 30,
              is_active: true,
              breaks: [],
            },
          ])
        }
      >
        ＋ เพิ่มช่วงตรวจ
      </button>
    </section>
  );
}
