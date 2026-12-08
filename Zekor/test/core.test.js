import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { ensureSameOrigin } from "../lib/http.js";
import { initials } from "../lib/catalog.js";

test("password hashes verify without storing the password", async () => {
  const password = "a-long-demo-password";
  const hash = await hashPassword(password);
  assert.match(hash, /^scrypt:[a-f0-9]+:[a-f0-9]+$/);
  assert.equal(hash.includes(password), false);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});

test("same-origin protection accepts the app origin and rejects another origin", () => {
  const previous = process.env.APP_ORIGIN;
  process.env.APP_ORIGIN = "https://zekor.example";
  try {
    assert.doesNotThrow(() => ensureSameOrigin(new Request("https://zekor.example/api/profile", { headers: { origin: "https://zekor.example" } })));
    assert.throws(
      () => ensureSameOrigin(new Request("https://zekor.example/api/profile", { headers: { origin: "https://malicious.example" } })),
      (error) => error.status === 403
    );
  } finally {
    if (previous === undefined) delete process.env.APP_ORIGIN;
    else process.env.APP_ORIGIN = previous;
  }
});

test("member initials remain compact and predictable", () => {
  assert.equal(initials("Tunde Adeyemi"), "TA");
  assert.equal(initials("Northline Logistics Limited"), "NL");
  assert.equal(initials(""), "ZM");
});
