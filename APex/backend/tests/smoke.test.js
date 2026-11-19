import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";

let server;
let base;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test("GET / responde JSON de salud", async () => {
  const res = await fetch(`${base}/`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.status, "ok");
});

test("ruta API inexistente devuelve 404 en JSON", async () => {
  const res = await fetch(`${base}/api/ruta-que-no-existe`);
  const body = await res.json();
  assert.equal(res.status, 404);
  assert.equal(body.message, "Ruta no encontrada");
});

test("carrito sin token devuelve 401", async () => {
  const res = await fetch(`${base}/api/cart`);
  assert.equal(res.status, 401);
});

test("login con datos inválidos devuelve 400 con errores de Zod", async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "no-es-email", password: "123" }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.ok(Array.isArray(body.errors));
});

test("el token de acceso se firma y se verifica; un token alterado falla", async () => {
  process.env.JWT_ACCESS_SECRET ||= "test-access-secret";
  const { generateAccessToken, verifyAccessToken } = await import(
    "../src/modules/auth/token.service.js"
  );
  const token = generateAccessToken({ id: 42, role: "CUSTOMER" });
  assert.equal(verifyAccessToken(token).id, 42);
  assert.throws(() => verifyAccessToken(`${token}tampered`));
});
