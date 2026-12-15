import { ResumeDetail, ResumeShell } from "../../../components/resume-workspace";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ResumeShell><ResumeDetail id={(await params).id} /></ResumeShell>;
}
