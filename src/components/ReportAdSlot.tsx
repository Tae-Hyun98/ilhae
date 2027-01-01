import { createContext, useContext } from "react";
import { ReportBanner } from "./ReportBanner";

export const ReportEnd = createContext(false);
type Props = { test: boolean; unitId?: string; adFree: boolean; width: number };
export function ReportAdSlot({ test, unitId, adFree, width }: Props) {
  const reached = useContext(ReportEnd);
  if (!reached || adFree || width < 320 || (!test && !unitId)) return null;
  return <ReportBanner test={test} unitId={unitId} />;
}
