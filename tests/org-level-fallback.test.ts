import { describe, it, expect, vi, afterEach } from "vitest";
import { ZohoAnalyticsClient } from "../src/zohoanalytics.js";
import { rateLimitHint } from "../src/tools.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const mk = () => new ZohoAnalyticsClient({ accessToken: "tok", dc: "com", orgId: "7", backoffBaseMs: 1, maxRetries: 0 });
const ok = JSON.stringify({ status: "success", data: { workspaces: [] } });

describe("org-level fallback (cross-org lists retire after March 2027)", () => {
  it("uses the old path while it answers", async () => {
    const f = vi.fn(async (..._a: [string | URL, RequestInit?]) => new Response(ok, { status: 200 }));
    vi.stubGlobal("fetch", f);
    await mk().getWorkspaces();
    expect(f).toHaveBeenCalledTimes(1);
    expect(String(f.mock.calls[0][0])).toMatch(/\/restapi\/v2\/workspaces$/);
  });

  it("falls back to the org-level path when the old one is gone", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string | URL) => {
      urls.push(String(u));
      return /\/restapi\/v2\/(workspaces|dashboards|recentviews)$/.test(String(u)) ? new Response("{}", { status: 404 }) : new Response(ok, { status: 200 });
    }));
    const c = mk();
    await c.getWorkspaces();
    await c.getDashboards();
    await c.getRecentViews();
    expect(urls.some((u) => u.endsWith("/orgs/workspaces"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/orgs/dashboards"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/orgs/recentitems"))).toBe(true);
  });

  it("other errors are not hidden by the fallback", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
    await expect(mk().getWorkspaces()).rejects.toThrow(/403/);
  });
});

describe("org header errors", () => {
  it("8083 and 8084 tell the model how to set the org", () => {
    for (const code of [8083, 8084]) expect(rateLimitHint(code)).toMatch(/zoho_get_orgs/);
  });
});
