/** Applicant door: a new case in the live workspace. */
import { CaseWorkspace } from "@/components/CaseWorkspace";

export const metadata = { title: "Apply · Income Qualification Calculator" };

export default function ApplyPage() {
  return <CaseWorkspace role="applicant" />;
}
