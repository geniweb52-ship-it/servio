import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { buildReport } from "@/lib/mock/history";
import { useServio } from "@/lib/store/restaurant";
import type { SalesReport } from "@/lib/types";
import { dayKey } from "@/lib/utils";
import { mockDelay } from "./_shared";

export type ReportRange = 7 | 30 | 90;

export async function getSalesReport(days: ReportRange): Promise<SalesReport> {
  if (IS_MOCK) {
    await mockDelay(450);
    return buildReport(days, useServio.getState().orders);
  }
  const to = new Date();
  const from = new Date(); from.setDate(to.getDate() - (days - 1));
  return http.get<SalesReport>(endpoints.stats.sales, { from: dayKey(from), to: dayKey(to) });
}
