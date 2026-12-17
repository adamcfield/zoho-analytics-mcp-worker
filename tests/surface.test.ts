/**
 * Tool-surface contract: names, annotations (MCP worker standard §4.3), the
 * MCP_READONLY / MCP_CORE gates, hidden rename aliases, and tools/list bytes.
 * In-memory MCP client <-> server, no network (no tool is actually invoked
 * against Zoho; alias calls fail schema validation before any fetch).
 */
import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerTools, rateLimitHint, guardSqlLength, edgeErrorHint, READ_VERBS, RENAMES, type RegisterToolsOptions } from "../src/tools.js";
import { ZohoAnalyticsClient } from "../src/zohoanalytics.js";

const noFetch = (async () => {
  throw new Error("network disabled in tests");
}) as unknown as typeof fetch;

async function connect(opts: RegisterToolsOptions = {}) {
  const server = new McpServer({ name: "zoho-analytics", version: "test" });
  registerTools(server, new ZohoAnalyticsClient({ accessToken: "test", fetch: noFetch } as never), opts);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

const verbOf = (name: string) => name.replace(/^zoho_/, "").split("_")[0];

describe("tool surface", async () => {
  const full = (await (await connect()).listTools()).tools;
  const readOnly = (await (await connect({ readOnly: true })).listTools()).tools;
  const core = (await (await connect({ core: true })).listTools()).tools;

  it("has the expected tool counts per mode", () => {
    expect(full.length).toBe(144);
    expect(readOnly.length).toBe(51);
    expect(core.length).toBe(26);
  });

  it("names every tool zoho_<verb>_<noun>, snake_case, <= 64 chars, unique", () => {
    const names = full.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) {
      expect(n, n).toMatch(/^zoho_[a-z0-9]+(_[a-z0-9]+)*$/);
      expect(n.length, n).toBeLessThanOrEqual(64);
    }
  });

  it("sets all four annotations on every tool", () => {
    for (const t of full) {
      for (const k of ["readOnlyHint", "destructiveHint", "idempotentHint", "openWorldHint"] as const) {
        expect(typeof t.annotations?.[k], `${t.name}.${k}`).toBe("boolean");
      }
    }
  });

  it("readOnlyHint is true exactly when the verb is a read verb (§4.3)", () => {
    const reads = new Set<string>(READ_VERBS);
    for (const t of full) {
      expect(t.annotations?.readOnlyHint, `${t.name} (verb "${verbOf(t.name)}")`).toBe(reads.has(verbOf(t.name)));
    }
  });

  it("read tools are never destructive", () => {
    for (const t of full.filter((t) => t.annotations?.readOnlyHint)) expect(t.annotations?.destructiveHint, t.name).toBe(false);
  });

  it("MCP_READONLY registers exactly the read-only tools", () => {
    expect(readOnly.map((t) => t.name).sort()).toEqual(full.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name).sort());
  });

  it("zoho_get_query_job says where the job_id comes from and what a 404 means", () => {
    const d = full.find((t) => t.name === "zoho_get_query_job")?.description ?? "";
    expect(d).toContain("SAME workspace_id");
    expect(d).toContain("8525");
    expect(d).toContain("start a new job");
  });

  it("zoho_read_view_data says to leave options empty (error 8542)", () => {
    const d = full.find((t) => t.name === "zoho_read_view_data")?.description ?? "";
    expect(d).toContain("8542");
    expect(d).toContain("Leave `options` empty");
  });

  it("zoho_get_query_table names query_table_id and where to get it", () => {
    const tool = full.find((t) => t.name === "zoho_get_query_table");
    expect(tool?.description).toContain("query_table_id");
    const prop = (tool?.inputSchema.properties as Record<string, { description?: string }>).query_table_id;
    expect(prop.description).toContain("zoho_list_views");
  });

  it("zoho_get_view_details names view_id as required and where to get it", () => {
    const tool = full.find((t) => t.name === "zoho_get_view_details");
    expect(tool?.description).toContain("Required argument: `view_id`");
    const props = tool?.inputSchema.properties as Record<string, { description?: string }>;
    expect(props.view_id.description).toContain("zoho_list_views");
    expect(tool?.inputSchema.required).toContain("view_id");
  });

  it("zoho_get_metadata says the names are exact and where to get them", () => {
    const tool = full.find((t) => t.name === "zoho_get_metadata");
    expect(tool?.description).toContain("7103");
    expect(tool?.description).toContain("zoho_list_workspaces");
    const props = tool?.inputSchema.properties as Record<string, { description?: string }>;
    expect(props.workspace_name.description).toContain("zoho_list_workspaces");
    expect(props.view_name.description).toContain("zoho_list_views");
  });

  it("zoho_query_data_async names the 6045 rate limit and rateLimitHint explains it", () => {
    const tool = full.find((t) => t.name === "zoho_query_data_async");
    expect(tool?.description).toContain("6045");
    const poll = full.find((t) => t.name === "zoho_get_query_job");
    expect(poll?.description).toContain("6045");
    expect(rateLimitHint(6045)).toContain("rate limit");
    expect(rateLimitHint(8132)).toContain("earlier jobs");
    expect(tool?.description).toContain("8132");
    expect(rateLimitHint(8119)).toContain("dashboard");
    expect(rateLimitHint(7103)).toBe("");
    expect(rateLimitHint(null)).toBe("");
  });

  it("guardSqlLength refuses a very long SQL and edgeErrorHint explains 520", () => {
    expect(() => guardSqlLength('SELECT 1')).not.toThrow();
    const big = `SELECT * FROM "P" WHERE "id" IN (${Array.from({ length: 450 }, (_, i) => `'${1000000000 + i}'`).join(",")})`;
    expect(() => guardSqlLength(big)).toThrow(/too long/);
    expect(edgeErrorHint(520)).toContain("IN list");
    expect(edgeErrorHint(400)).toBe("");
  });

  it("MCP_CORE is a subset of the full surface", () => {
    const all = new Set(full.map((t) => t.name));
    for (const t of core) expect(all.has(t.name), t.name).toBe(true);
  });
});

describe("rename aliases", () => {
  it("every rename target exists and no old name is reused", async () => {
    const names = new Set((await (await connect()).listTools()).tools.map((t) => t.name));
    for (const [old, target] of Object.entries(RENAMES)) {
      expect(names.has(target), target).toBe(true);
      expect(names.has(old), old).toBe(false); // hidden from tools/list
    }
  });

  it("old names stay callable (reach the tool's schema validation, not 'not found')", async () => {
    const client = await connect();
    for (const old of Object.keys(RENAMES)) {
      const res = (await client.callTool({ name: old, arguments: {} })) as { isError?: boolean; content: { text: string }[] };
      expect(res.isError, old).toBe(true);
      expect(res.content[0].text, old).not.toMatch(/not found/i);
      expect(res.content[0].text, old).toMatch(/validation|invalid|required/i);
    }
  });

  it("aliases follow their target's gates (MCP_CORE drops an alias with its target)", async () => {
    const client = await connect({ core: true });
    const res = (await client.callTool({ name: "zoho_automl_whatif", arguments: {} })) as { isError?: boolean; content: { text: string }[] };
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toMatch(/not found/i);
  });

  it("custom tools/list is byte-identical to the SDK's native listing minus aliases", async () => {
    const ours = (await (await connect()).listTools()).tools;
    const native = (await (await connect({ hideAliases: false })).listTools()).tools.filter((t) => !(t.name in RENAMES));
    expect(JSON.stringify(ours)).toBe(JSON.stringify(native));
  });
});

import { rateLimitHint as hint7407 } from "../src/tools.js";
describe("1.11.17 column hint", () => {
  it("explains errorCode 7407", () => {
    expect(hint7407(7407)).toMatch(/Double-quote/);
  });
});
