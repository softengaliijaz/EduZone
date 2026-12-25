import test from "node:test";
import assert from "node:assert/strict";
import { authorizeRoles } from "../src/middlewares/auth_middleware.js";

test("authorizeRoles allows an included role", () => {
  const middleware = authorizeRoles("student");
  const req = { user: { user_type: "student" } };
  let nextCalled = false;

  middleware(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test("authorizeRoles rejects a role outside the allowed set", () => {
  const middleware = authorizeRoles("admin");
  const req = { user: { user_type: "student" } };
  let statusCode = null;
  let payload = null;

  middleware(
    req,
    {
      status(code) {
        statusCode = code;
        return {
          json(value) {
            payload = value;
          },
        };
      },
    },
    () => {},
  );

  assert.equal(statusCode, 403);
  assert.equal(payload.success, false);
});
