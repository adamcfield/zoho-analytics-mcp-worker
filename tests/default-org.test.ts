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

  it("a failed lookup is tried again on the next read, and stops after 3 tries", async () => {
    let orgCalls = 0;
    const f = vi.fn(async (...[url]: FetchArgs) => {
      if (String(url).includes("/restapi/v2/orgs")) {
        orgCalls++;
        return orgCalls === 1 ? new Response("down", { status: 503 }) : new Response(orgs, { status: 200 });
      }
      return new Response(ok, { status: 200 });
    });
    vi.stubGlobal("fetch", f);
    const c = mk();
    await c.getWorkspaces();
    await c.getWorkspaces();
    const last = f.mock.calls.at(-1)![1]?.headers as Record<string, string>;
    expect(last["ZANALYTICS-ORGID"]).toBe("2");
    expect(orgCalls).toBe(2);

    // A lookup that never works is not repeated for ever.
    let bad = 0;
    vi.stubGlobal("fetch", vi.fn(async (...[url]: FetchArgs) => {
      if (String(url).includes("/restapi/v2/orgs")) { bad++; return new Response("down", { status: 503 }); }
      return new Response(ok, { status: 200 });
    }));
    const d = mk();
    for (let i = 0; i < 5; i++) await d.getWorkspaces();
    expect(bad).toBe(3);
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
