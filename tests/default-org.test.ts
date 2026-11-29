import { describe, it, expect, vi, afterEach } from "vitest";
import { ZohoAnalyticsClient } from "../src/zohoanalytics.js";

type FetchArgs = [input: string | URL, init?: RequestInit];
function mockSequence(bodies: string[]) {
  let i = 0;
  return vi.fn(async (..._args: FetchArgs) => new Response(bodies[Math.min(i++, bodies.length - 1)], { status: 200 }));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("default org fallback (no orgId configured)", () => {
  const orgs = JSON.stringify({ status: "success", data: { orgs: [{ orgId: "1", isDefault: false }, { orgId: "2", isDefault: true }] } });
  const ok = JSON.stringify({ status: "success", data: {} });
  const mk = () => new ZohoAnalyticsClient({ accessToken: "tok", dc: "com", backoffBaseMs: 1, maxRetries: 0 });

  it("reads use the default org, looked up once", async () => {
    const f = mockSequence([orgs, ok, ok]);
    vi.stubGlobal("fetch", f);
    const c = mk();
    await c.getWorkspaces();
    await c.getWorkspaces();
    expect(f).toHaveBeenCalledTimes(3);
    const h = f.mock.calls[1][1]?.headers as Record<string, string>;
    expect(h["ZANALYTICS-ORGID"]).toBe("2");
  });

  it("writes never guess an org", async () => {
    const f = mockSequence([ok]);
    vi.stubGlobal("fetch", f);
    await mk().createWorkspace("w").catch(() => undefined);
    expect(f).toHaveBeenCalledTimes(1);
    const h = f.mock.calls[0][1]?.headers as Record<string, string>;
    expect(h["ZANALYTICS-ORGID"]).toBeUndefined();
  });
});
