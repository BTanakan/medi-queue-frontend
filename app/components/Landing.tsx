import "./landing.css";

const questions = [
  [
    "การใช้งาน",
    "คลินิกแต่ละแห่งใช้ระบบนัดหมายแยกกันไหม",
    "คลินิกทั่วไปและคลินิกทันตกรรมใช้ระบบนัดหมายเดียวกัน โดยแยกข้อมูลและสิทธิ์ของแต่ละคลินิก",
  ],
  [
    "สิทธิ์",
    "ใครจัดการข้อมูลคลินิกได้บ้าง",
    "Super Admin สมัครคลินิกใหม่ได้ ส่วน Clinic Admin จัดการข้อมูลและเวลาเปิด–ปิดเฉพาะคลินิกที่ได้รับสิทธิ์",
  ],
  [
    "คู่มือ",
    "ตั้งเวลาเปิด–ปิดอย่างไร",
    "เข้าสู่ระบบ เลือก Clinic Management แล้วเลือกคลินิก เปิดสวิตช์วันที่ให้บริการ ระบุเวลาเปิดและเวลาปิด จากนั้นกดบันทึกการแก้ไข",
  ],
];

export default function Landing() {
  return (
    <div className="portal" id="top" lang="th">
      <header className="mqHeader">
        <div className="utility">
          <div className="rail">
            <a className="corp" href="#top">
              <i /> MEDIQUEUE
            </a>
            <span>ระบบนัดหมายออนไลน์</span>
          </div>
        </div>
        <nav className="rail" aria-label="เมนูหลัก">
          <a className="mqLogo" href="#top">
            MEDI<span>QUEUE</span>
            <sup>+</sup>
          </a>
          <div className="menu">
            <a href="#top">หน้าหลัก</a>
            <a href="#features">ฟีเจอร์</a>
            <a href="#clinics">คลินิกที่รองรับ</a>
            <a href="#notice">คำถามที่พบบ่อย</a>
          </div>
          <a className="play" href="/auth/login">
            เข้าสู่ระบบ <b>↗</b>
          </a>
        </nav>
      </header>
      <main>
        <section className="intro">
          <div className="rail split">
            <div>
              <b className="label">MEDIQUEUE / ระบบนัดหมายออนไลน์</b>
              <h1>
                ผู้ป่วยจองเองได้
                <br />
                <span>คลินิกจัดคิวง่ายขึ้น</span>
              </h1>
              <p>
                จัดการนัดหมาย ตารางตรวจของแพทย์ และสถานะผู้ป่วยในที่เดียว
                สำหรับคลินิกทั่วไปและคลินิกทันตกรรม
              </p>
              <a className="start" href="/auth/login">
                เข้าสู่ระบบ <span>↗</span>
              </a>
            </div>
            <section id="features">
              <h2>ใครใช้ MediQueue ได้บ้าง</h2>
              {[
                [
                  "ผู้ป่วย",
                  "เลือกเวลาว่างและจองนัดหมายออนไลน์ได้เอง ลดการโทรจองคิว",
                ],
                [
                  "เจ้าหน้าที่",
                  "จัดคิวและตรวจสอบตารางแพทย์ เพื่อป้องกันการจองแพทย์คนเดียวกันซ้ำในเวลาเดียวกัน",
                ],
                [
                  "เจ้าของคลินิก",
                  "ดูภาพรวมการนัดหมายและติดตามสถานะผู้ป่วยแต่ละคิว",
                ],
              ].map(([title, text], i) => (
                <article key={title}>
                  <b>0{i + 1}</b>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </section>
          </div>
        </section>
        <div className="rail split lower">
          <section id="clinics">
            <h2>คลินิกที่รองรับ</h2>
            <p>คลินิกทั่วไปและคลินิกทันตกรรมใช้ระบบนัดหมายเดียวกัน</p>
            <ul>
              <li>
                คลินิกทั่วไป <b>รองรับแล้ว</b>
              </li>
              <li>
                คลินิกทันตกรรม <b>รองรับแล้ว</b>
              </li>
              <li>
                คลินิกกายภาพบำบัด <span>อยู่ในแผนพัฒนา</span>
              </li>
            </ul>
          </section>
          <section id="notice">
            <h2>คำถามที่พบบ่อย</h2>
            <p>
              แต่ละคลินิกสมัครใช้งานและจัดการข้อมูลของตนเองได้
              ทีมงานเข้าถึงเฉพาะข้อมูลของคลินิกที่ได้รับสิทธิ์
            </p>
            {questions.map(([tag, title, body]) => (
              <details key={tag}>
                <summary>{title}</summary>
                <p>{body}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <footer className="rail">
        © MEDIQUEUE <a href="#top">กลับด้านบน ↑</a>
      </footer>
    </div>
  );
}
