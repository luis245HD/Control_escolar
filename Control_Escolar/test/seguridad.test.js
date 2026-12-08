const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
process.env.JWT_SECRET = "secreto-de-pruebas-1234567890";
process.env.LOGIN_MAX = "3";
const app = require("../app");
const Usuario = require("../models/Usuario");

let mongod;
before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
after(async () => { await mongoose.disconnect(); await mongod.stop(); });

test("limita intentos de login y no revela detalles internos", async () => {
  await Usuario.create({ correo: "a@x.com", password: "clave-larga-1", rol: "admin" });
  const intento = (password) => request(app).post("/api/auth/login").send({ correo: "a@x.com", password });
  for (let i = 0; i < 3; i++) assert.equal((await intento("mala")).status, 401);
  assert.equal((await intento("mala")).status, 429);
  // ni siquiera la contraseña correcta pasa mientras dure el bloqueo
  assert.equal((await intento("clave-larga-1")).status, 429);

  // JSON mal formado -> 400 controlado; cabeceras de seguridad presentes
  const r = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{malo");
  assert.ok([400, 429].includes(r.status));
  const h = await request(app).get("/api/nada");
  assert.ok(h.headers["x-content-type-options"]);
  assert.equal(h.headers["x-powered-by"], undefined);
});
