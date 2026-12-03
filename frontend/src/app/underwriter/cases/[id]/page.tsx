"use client";
/** Underwriter review: the same live workspace, loaded with the saved case. */
import { useParams } from "next/navigation";
import { CaseWorkspace } from "@/components/CaseWorkspace";

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  return <CaseWorkspace role="underwriter" caseId={id} />;
}
