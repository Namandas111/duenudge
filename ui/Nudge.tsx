"use client";
import { logNudge } from "@/lib/actions";
import Draft from "./Draft";
export default function Nudge({ id, stage, ...d }: { id: string; stage: number; to: string; subject: string; body: string }) {
  return <Draft {...d} sent={() => logNudge(id, stage)} />;
}
