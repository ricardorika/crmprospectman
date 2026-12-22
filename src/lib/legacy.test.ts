import { describe, it, expect } from "vitest";
import { parseLegacyBackup, LEGACY_CONSOLE_SNIPPET } from "./legacy";

const backup = {
  criapet_status: JSON.stringify({ "@a": { s: "respondeu", t: 1765000000000, n: "ok", m: "Curta (pergunta)" }, "@b": { s: "lixo" } }),
  criapet_tpls: JSON.stringify({ "Curta (pergunta)": "oi {nome}", Meu: "olá" }),
  criapet_active: JSON.stringify(["Meu"]),
  criapet_curtpl: JSON.stringify("Meu"),
  criapet_auto: JSON.stringify(false),
  criapet_web: JSON.stringify(true),
  criapet_pw: JSON.stringify("segredo"),
};

describe("parseLegacyBackup", () => {
  const r = parseLegacyBackup(JSON.stringify(backup));
  it("reads valid statuses and drops invalid ones", () => {
    expect(r.statuses["@a"]).toEqual({ s: "respondeu", t: 1765000000000, n: "ok", m: "Curta (pergunta)" });
    expect(r.statuses["@b"]).toBeUndefined();
  });
  it("maps templates and active flags", () => {
    expect(r.templates).toEqual([
      { name: "Curta (pergunta)", body: "oi {nome}", active: false },
      { name: "Meu", body: "olá", active: true },
    ]);
  });
  it("maps settings", () => {
    expect(r.settings).toEqual({ current_template: "Meu", auto_rotate: false, use_web: true });
  });
  it("never exposes the password", () => {
    expect(JSON.stringify(r)).not.toContain("segredo");
  });
  it("treats missing active list as all active", () => {
    const r2 = parseLegacyBackup(JSON.stringify({ criapet_tpls: JSON.stringify({ X: "x" }) }));
    expect(r2.templates[0].active).toBe(true);
    expect(r2.statuses).toEqual({});
  });
  it("rejects garbage", () => {
    expect(() => parseLegacyBackup("nope")).toThrow("Backup inválido");
    expect(() => parseLegacyBackup("{}")).toThrow("Backup inválido");
    expect(() => parseLegacyBackup('{"other":1}')).toThrow("Backup inválido");
  });
});

describe("LEGACY_CONSOLE_SNIPPET", () => {
  it("collects criapet_ keys except the password", () => {
    const store: Record<string, string> = { ...backup, unrelated: "1" };
    let saved = "";
    const g = globalThis as Record<string, unknown>;
    // Like the real Storage: own enumerable keys are the stored items; getItem lives on the prototype.
    const ls = Object.assign(Object.create({ getItem: (k: string) => store[k] ?? null }), store);
    g.localStorage = ls;
    g.Blob = class { constructor(parts: string[]) { saved = parts.join(""); } };
    g.URL = { createObjectURL: () => "blob:x" };
    g.document = { createElement: () => ({ click() {} }) };
    new Function(LEGACY_CONSOLE_SNIPPET)();
    const out = JSON.parse(saved);
    expect(Object.keys(out).sort()).toEqual(Object.keys(backup).filter((k) => k !== "criapet_pw").sort());
  });
});
