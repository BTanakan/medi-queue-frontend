import ClinicsPage from "../admin/clinics/ClinicsPage";

export const metadata = { title: "คลินิกที่ดูแล | MediQueue" };

export default function Page() {
  return <ClinicsPage platformOnly={false} />;
}
