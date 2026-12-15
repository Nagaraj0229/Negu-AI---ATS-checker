import { ResumeVersions } from "../../../../components/resume-versions";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ResumeVersions id={(await params).id} />;
}
