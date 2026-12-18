import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../../../lib/auth";
import {
  getAdminGoogleSearchOverview,
  getAdminGscIndexMonitoring,
  getSafeGoogleSearchStatus,
  PRIORITY_INSPECTION_URLS,
  SearchConsolePeriod,
} from "../../../lib/admin-data/google-search-console";
import { getLatestImportedGscCoverageReport } from "../../../lib/admin-data/gsc-indexing-snapshot";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = await verifySessionToken(sessionToken);

  if (!isAuthenticated) {
    return NextResponse.json(
      { error: "Unauthorized: Admin session required" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const periodParam = searchParams.get("period");
  const period: SearchConsolePeriod =
    periodParam === "24h" || periodParam === "7d" || periodParam === "30d"
      ? periodParam
      : "30d";

  const inspectParam = searchParams.get("inspect");
  const targetUrlParam = searchParams.get("url")?.trim();

  const overview = await getAdminGoogleSearchOverview(period);
  const safeStatus = getSafeGoogleSearchStatus(overview);
  const importedCoverageReport = getLatestImportedGscCoverageReport();

  let indexMonitoring = null;
  if (inspectParam === "1" || inspectParam === "true") {
    const targets = targetUrlParam
      ? [{ path: targetUrlParam, label: targetUrlParam }]
      : PRIORITY_INSPECTION_URLS;
    indexMonitoring = await getAdminGscIndexMonitoring(targets);
  }

  return NextResponse.json(
    {
      ...safeStatus,
      apiDerived: {
        searchAnalytics: safeStatus,
        indexMonitoring,
      },
      importedCoverageReport,
    },
    {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    }
  );
}
