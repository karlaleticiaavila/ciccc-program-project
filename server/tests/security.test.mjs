import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import User from "../dist/models/User.js";
import Milestone from "../dist/models/Milestone.js";
import Evidence from "../dist/models/Evidence.js";
import { authMiddleware, requireMentor } from "../dist/middleware/authMiddleware.js";
import { requireOAuthBridge } from "../dist/middleware/oauthBridge.js";
import { getEvidenceById, getEvidenceByMilestone } from "../dist/controllers/evidenceController.js";

function response() {
  return { statusCode: 200, body: null, status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } };
}
const owner = "507f1f77bcf86cd799439011";
const milestone = "507f1f77bcf86cd799439012";
const evidence = "507f1f77bcf86cd799439013";

test("OAuth bridge fails closed and accepts configured server secret", () => {
  const original = process.env.OAUTH_SYNC_SECRET;
  process.env.OAUTH_SYNC_SECRET = "test-only-bridge-secret-at-least-32-characters";
  try {
    let called = 0;
    for (const value of [undefined, "invalid", process.env.OAUTH_SYNC_SECRET]) {
      const res = response();
      requireOAuthBridge({ get: () => value }, res, () => called++);
      assert.equal(res.statusCode, value === process.env.OAUTH_SYNC_SECRET ? 200 : 401);
    }
    assert.equal(called, 1);
  } finally {
    if (original === undefined) delete process.env.OAUTH_SYNC_SECRET;
    else process.env.OAUTH_SYNC_SECRET = original;
  }
});

test("authentication loads current role rather than trusting token role", async (t) => {
  process.env.JWT_SECRET = "test-only-jwt-secret-at-least-32-characters";
  t.mock.method(User, "findById", () => ({ select: async () => ({ id: owner, role: "user" }) }));
  const token = jwt.sign({ userId: owner, role: "mentor" }, process.env.JWT_SECRET);
  const req = { headers: { authorization: "Bearer " + token } };
  let called = false;
  await authMiddleware(req, response(), () => called = true);
  assert.ok(called);
  assert.equal(req.user.role, "user");
  const res = response();
  requireMentor(req, res, () => assert.fail("not a mentor"));
  assert.equal(res.statusCode, 403);
  const mentorRes = response();
  requireMentor({ user: { role: "mentor" } }, mentorRes, () => called = true);
  assert.equal(mentorRes.statusCode, 200);
  const bad = response();
  await authMiddleware({ headers: {} }, bad, () => assert.fail("anonymous"));
  assert.equal(bad.statusCode, 401);
});

test("private evidence rejects a user who does not own the parent", async (t) => {
  t.mock.method(Evidence, "findById", async () => ({ milestoneId: milestone }));
  t.mock.method(Milestone, "exists", async () => null);
  t.mock.method(Evidence, "find", () => assert.fail("must not read evidence"));
  const req = { user: { userId: owner }, params: { id: evidence, milestoneId: milestone } };
  for (const handler of [getEvidenceById, getEvidenceByMilestone]) {
    const res = response();
    await handler(req, res);
    assert.equal(res.statusCode, 404);
  }
});
