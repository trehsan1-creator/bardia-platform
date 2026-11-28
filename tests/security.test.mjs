import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { getRequestFingerprint, hashToken, isRateLimited, verifyBootstrapSecret, verifySameOrigin } from "../lib/security.ts";

const request = (url, origin, forwardedFor = "203.0.113.8, 10.0.0.1") => ({
  url,
  headers: new Headers({ ...(origin ? { origin } : {}), "x-forwarded-for": forwardedFor }),
});

test("bootstrap-secret comparison accepts only the expected secret", () => {
  assert.equal(verifyBootstrapSecret("a long one-time value", "a long one-time value"), true);
  assert.equal(verifyBootstrapSecret("different value", "a long one-time value"), false);
});

test("same-origin checks reject missing, malformed, and cross-origin requests", () => {
  assert.equal(verifySameOrigin(request("https://bardia.example/api", "https://bardia.example")), true);
  assert.equal(verifySameOrigin(request("https://bardia.example/api", "https://attacker.example")), false);
  assert.equal(verifySameOrigin(request("https://bardia.example/api", "not a url")), false);
  assert.equal(verifySameOrigin(request("https://bardia.example/api", null)), false);
});

test("order access tokens and request fingerprints are one-way hashes", () => {
  assert.equal(hashToken("guest-secret"), createHash("sha256").update("guest-secret").digest("hex"));
  const first = getRequestFingerprint(request("https://bardia.example/api", "https://bardia.example"));
  assert.equal(first, getRequestFingerprint(request("https://bardia.example/api", "https://bardia.example")));
  assert.notEqual(first, getRequestFingerprint(request("https://bardia.example/api", "https://bardia.example", "198.51.100.4")));
  assert.match(first, /^[a-f0-9]{24}$/);
});

test("in-memory rate limits are isolated per key and activate after the threshold", () => {
  const key = `test:${randomUUID()}`;
  for (let attempt = 0; attempt < 8; attempt += 1) assert.equal(isRateLimited(key), false);
  assert.equal(isRateLimited(key), true);
  assert.equal(isRateLimited(`${key}:other`), false);
});
