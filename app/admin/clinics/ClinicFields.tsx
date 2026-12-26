import { days, type Clinic } from "./clinic";
import Icon from "./Icon";

type Props = {
  draft: Clinic;
  change: (fields: Partial<Clinic>) => void;
};

export function ClinicDetails({ draft, change }: Props) {
  const existing = draft.id !== 0;
  return (
    <section>
      <h3>
        <Icon name="clinic" />
        ข้อมูลพื้นฐาน
      </h3>
      <label>
        ชื่อคลินิก <em>*</em>
        <input
          id="clinic-name"
          required
          maxLength={120}
          placeholder="เช่น คลินิกสุขใจ"
          value={draft.name}
          onChange={(e) => change({ name: e.target.value })}
        />
      </label>
      <label>
        ประเภทคลินิก
        <input
          list="types"
          placeholder="เลือกหรือพิมพ์ประเภท"
          maxLength={80}
          disabled={existing}
          value={draft.type}
          onChange={(e) => change({ type: e.target.value })}
        />
      </label>
      <datalist id="types">
        {[
          "เวชกรรมทั่วไป",
          "ทันตกรรม",
          "กายภาพบำบัด",
          "ผิวหนัง",
          "สหคลินิก",
        ].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <label>
        เบอร์โทรศัพท์
        <input
          type="tel"
          maxLength={30}
          placeholder="02 000 0000"
          value={draft.phone}
          onChange={(e) => change({ phone: e.target.value })}
        />
      </label>
      <label>
        อีเมล
        <input
          type="email"
          maxLength={254}
          placeholder="clinic@example.com"
          value={draft.email}
          onChange={(e) => change({ email: e.target.value })}
        />
      </label>
      <label>
        ที่อยู่
        <textarea
          rows={2}
          maxLength={500}
          placeholder="เลขที่ หมู่ ซอย ถนน"
          value={draft.address}
          onChange={(e) => change({ address: e.target.value })}
        />
      </label>
      <label>
        ตำบล / แขวง
        <input
          value={draft.subdistrict}
          onChange={(e) => change({ subdistrict: e.target.value })}
        />
      </label>
      <label>
        อำเภอ / เขต
        <input
          value={draft.district}
          onChange={(e) => change({ district: e.target.value })}
        />
      </label>
      <label>
        จังหวัด
        <input
          value={draft.province}
          onChange={(e) => change({ province: e.target.value })}
        />
      </label>
      <label>
        รหัสไปรษณีย์
        <input
          inputMode="numeric"
          pattern="[0-9]{5}"
          maxLength={5}
          value={draft.postalCode}
          onChange={(e) => change({ postalCode: e.target.value })}
        />
      </label>
      <label>
        หมายเหตุ
        <input
          maxLength={250}
          placeholder="ข้อมูลเพิ่มเติม (ถ้ามี)"
          value={draft.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </label>
    </section>
  );
}

export function OpeningHours({ draft, change }: Props) {
  const openDays = draft.hours.filter((h) => h.open).length;
  return (
    <>
      <h3>
        <Icon name="clock" />
        เวลาเปิด–ปิด <small>เปิด {openDays} วัน/สัปดาห์</small>
      </h3>
      <p>
        {draft.timezone === "Asia/Bangkok"
          ? "เวลาประเทศไทย (UTC+7)"
          : draft.timezone}
      </p>
      <div className="hours">
        {draft.hours.map((hour, i) => {
          const update = (fields: Partial<typeof hour>) =>
            change({
              hours: draft.hours.map((h, j) =>
                i === j ? { ...h, ...fields } : h,
              ),
            });
          return (
            <div className="day" key={days[i]}>
              <button
                type="button"
                role="switch"
                aria-checked={hour.open}
                onClick={() => update({ open: !hour.open })}
              >
                <i />
                {days[i]}
              </button>
              {hour.open ? (
                <>
                  <input
                    type="time"
                    required
                    aria-label={`เวลาเปิดวัน${days[i]}`}
                    value={hour.start}
                    onChange={(e) =>
                      update({ start: e.target.value })
                    }
                  />
                  <span>–</span>
                  <input
                    type="time"
                    required
                    aria-label={`เวลาปิดวัน${days[i]}`}
                    value={hour.end}
                    onChange={(e) => update({ end: e.target.value })}
                  />
                </>
              ) : (
                <span className="closed">ปิดทำการ</span>
              )}
            </div>
          );
        })}
      </div>
      <button
        className="copy"
        type="button"
        disabled={!draft.hours[0].open || openDays < 2}
        onClick={() =>
          change({
            hours: draft.hours.map((h) =>
              h.open ? { ...draft.hours[0] } : h,
            ),
          })
        }
      >
        <Icon name="copy" />
        ใช้เวลาวันจันทร์กับทุกวันที่เปิด
      </button>
    </>
  );
}

export function AdditionalDetails({ draft, change }: Props) {
  const existing = draft.id !== 0;
  return (
    <>
      <h3 style={{ marginTop: 20 }}>ข้อมูลเพิ่มเติม</h3>
      <label>
        รหัสคลินิก
        <input
          placeholder="CLN-001"
          disabled={existing}
          value={draft.code}
          onChange={(e) => change({ code: e.target.value })}
        />
      </label>
      <label>
        เลขใบอนุญาต
        <input
          disabled={existing}
          value={draft.license}
          onChange={(e) => change({ license: e.target.value })}
        />
      </label>
      <label>
        รายละเอียดคลินิก
        <input
          value={draft.description}
          onChange={(e) => change({ description: e.target.value })}
        />
      </label>
      <label>
        URL โลโก้
        <input
          type="url"
          pattern="https?://.+"
          placeholder="https://"
          value={draft.logo}
          onChange={(e) => change({ logo: e.target.value })}
        />
      </label>
      <div className="flex gap-3">
        <label className="flex-1">
          ละติจูด
          <input
            type="number"
            step="any"
            min="-90"
            max="90"
            value={draft.latitude}
            onChange={(e) => change({ latitude: e.target.value })}
          />
        </label>
        <label className="flex-1">
          ลองจิจูด
          <input
            type="number"
            step="any"
            min="-180"
            max="180"
            value={draft.longitude}
            onChange={(e) => change({ longitude: e.target.value })}
          />
        </label>
      </div>
      <button
        className="mt-5"
        type="button"
        role="switch"
        aria-checked={draft.active}
        onClick={() => change({ active: !draft.active })}
      >
        <i />
        เปิดใช้งานคลินิก
      </button>
    </>
  );
}
