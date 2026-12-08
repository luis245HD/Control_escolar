const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
process.env.JWT_SECRET = "secreto-de-pruebas-1234567890";
process.env.LOGIN_MAX = "1000";
const jwt = require("jsonwebtoken");
const app = require("../app");
const Usuario = require("../models/Usuario");
const Asistencia = require("../models/Asistencia");
const Calificacion = require("../models/Calificacion");
const Materia = require("../models/Materia");
const Grupo = require("../models/Grupo");

let mongod;
before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();
});
after(async () => { await mongoose.disconnect(); await mongod.stop(); });

const as = (token) => new Proxy({}, {
  get: (_, m) => (url) => {
    const r = request(app)[m](url);
    return token ? r.set("Authorization", `Bearer ${token}`) : r;
  },
});
const login = async (correo, password) =>
  (await request(app).post("/api/auth/login").send({ correo, password })).body.token;

test("autenticación: login, contraseña cifrada y token", async () => {
  await Usuario.create({ correo: "Adm@x.com", password: "clave-admin-1", rol: "admin" });
  const raw = await Usuario.findOne({ correo: "adm@x.com" }).select("+password");
  assert.notEqual(raw.password, "clave-admin-1");
  assert.match(raw.password, /^\$2[aby]\$/);

  const ok = await request(app).post("/api/auth/login").send({ correo: "adm@x.com", password: "clave-admin-1" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.usuario.password, undefined);
  assert.equal((await request(app).post("/api/auth/login").send({ correo: "adm@x.com", password: "mala" })).status, 401);
  assert.equal((await request(app).post("/api/auth/login").send({ correo: "no@x.com", password: "mala" })).status, 401);
  assert.equal((await request(app).post("/api/auth/login").send({ correo: { $ne: "" }, password: { $ne: "" } })).status, 400);

  assert.equal((await as(null).get("/api/alumnos")).status, 401);
  assert.equal((await as("basura").get("/api/alumnos")).status, 401);
  const vencido = jwt.sign({ id: raw._id }, process.env.JWT_SECRET, { expiresIn: -10 });
  assert.equal((await as(vencido).get("/api/alumnos")).status, 401);
  const falso = jwt.sign({ id: raw._id }, "otro-secreto-distinto-123");
  assert.equal((await as(falso).get("/api/alumnos")).status, 401);
  assert.equal((await as(ok.body.token).get("/api/auth/me")).status, 200);
});

test("CRUD completo, relaciones, validaciones y cascada (admin)", async () => {
  const api = as(await login("adm@x.com", "clave-admin-1"));
  const doc = (await api.post("/api/docentes").send({ nombre: "Prof", correo: "p@x.com" })).body;
  const mat = (await api.post("/api/materias").send({ nombre: "Mate", clave: "m1", horas: 4, docente: doc._id })).body;
  assert.equal(mat.clave, "M1");
  const gr = (await api.post("/api/grupos").send({ nombre: "1A", ciclo: "2026", tutor: doc._id, materias: [mat._id] })).body;
  const al = (await api.post("/api/alumnos").send({ nombre: "Ana", correo: "A@x.com", carrera: "TI", grupo: gr._id })).body;
  assert.equal(al.correo, "a@x.com");
  assert.equal((await api.post("/api/asistencias").send({ alumno: al._id, materia: mat._id, fecha: "2026-12-01", estado: "presente" })).status, 201);
  assert.equal((await api.post("/api/calificaciones").send({ alumno: al._id, materia: mat._id, periodo: "P1", calificacion: 9 })).status, 201);
  assert.equal((await api.put(`/api/alumnos/${al._id}`).send({ carrera: "Admin" })).body.carrera, "Admin");

  // validaciones
  const fake = new mongoose.Types.ObjectId().toString();
  assert.equal((await api.post("/api/alumnos").send({ nombre: "x" })).status, 400);
  assert.equal((await api.post("/api/alumnos").send({ nombre: "x", correo: "malo", carrera: "c" })).status, 400);
  assert.equal((await api.post("/api/alumnos").send({ nombre: "x", correo: "x@x.com", carrera: "c", grupo: fake })).status, 400);
  assert.equal((await api.get("/api/alumnos/abc")).status, 400);
  assert.equal((await api.get(`/api/alumnos/${fake}`)).status, 404);
  assert.equal((await api.post("/api/docentes").send({ nombre: "D2", correo: "p@x.com" })).status, 409);
  assert.equal((await api.post("/api/calificaciones").send({ alumno: al._id, materia: mat._id, periodo: "P2", calificacion: 11 })).status, 400);
  assert.equal((await api.post("/api/calificaciones").send({ alumno: al._id, materia: mat._id, periodo: "P1", calificacion: 8 })).status, 409);
  assert.equal((await api.post("/api/asistencias").send({ alumno: al._id, materia: mat._id, fecha: "2026-12-02", estado: "volando" })).status, 400);
  assert.equal((await api.get("/api/alumnos?correo[$ne]=x")).status, 200);

  // cascada: borrar alumno elimina sus asistencias/calificaciones; borrar materia la saca de grupos
  assert.equal((await api.delete(`/api/alumnos/${al._id}`)).status, 200);
  assert.equal(await Asistencia.countDocuments({ alumno: al._id }), 0);
  assert.equal(await Calificacion.countDocuments({ alumno: al._id }), 0);
  assert.equal((await api.delete(`/api/materias/${mat._id}`)).status, 200);
  assert.deepEqual((await Grupo.findById(gr._id)).materias, []);
  assert.equal((await api.delete(`/api/docentes/${doc._id}`)).status, 200);
  assert.equal((await Grupo.findById(gr._id)).tutor, undefined);
});

test("autorización por roles", async () => {
  const admin = as(await login("adm@x.com", "clave-admin-1"));
  const d1 = (await admin.post("/api/docentes").send({ nombre: "D1", correo: "d1@x.com" })).body;
  const d2 = (await admin.post("/api/docentes").send({ nombre: "D2", correo: "d2@x.com" })).body;
  const m1 = (await admin.post("/api/materias").send({ nombre: "M1", clave: "A1", horas: 3, docente: d1._id })).body;
  const m2 = (await admin.post("/api/materias").send({ nombre: "M2", clave: "A2", horas: 3, docente: d2._id })).body;
  const a1 = (await admin.post("/api/alumnos").send({ nombre: "Al1", correo: "al1@x.com", carrera: "c" })).body;
  const a2 = (await admin.post("/api/alumnos").send({ nombre: "Al2", correo: "al2@x.com", carrera: "c" })).body;

  // rol docente/alumno exige vínculo; contraseña corta se rechaza
  assert.equal((await admin.post("/api/usuarios").send({ correo: "u@x.com", password: "clave-larga-1", rol: "docente" })).status, 400);
  assert.equal((await admin.post("/api/usuarios").send({ correo: "u@x.com", password: "corta", rol: "admin" })).status, 400);
  assert.equal((await admin.post("/api/usuarios").send({ correo: "u@x.com", password: "clave-larga-1", rol: "root" })).status, 400);
  await admin.post("/api/usuarios").send({ correo: "doc1@x.com", password: "clave-doc-1", rol: "docente", docente: d1._id });
  await admin.post("/api/usuarios").send({ correo: "alu1@x.com", password: "clave-alu-1", rol: "alumno", alumno: a1._id });
  const doc = as(await login("doc1@x.com", "clave-doc-1"));
  const alu = as(await login("alu1@x.com", "clave-alu-1"));

  // cambio de contraseña por admin: queda cifrada y funciona
  const u = (await admin.get("/api/usuarios")).body.find((x) => x.correo === "doc1@x.com");
  assert.equal(u.password, undefined);
  await admin.put(`/api/usuarios/${u._id}`).send({ password: "nueva-clave-2" });
  assert.equal((await request(app).post("/api/auth/login").send({ correo: "doc1@x.com", password: "clave-doc-1" })).status, 401);
  const doc2 = as(await login("doc1@x.com", "nueva-clave-2"));
  assert.ok(doc2);

  // solo admin gestiona usuarios y escribe catálogos
  for (const c of [doc2, alu]) {
    assert.equal((await c.get("/api/usuarios")).status, 403);
    assert.equal((await c.post("/api/materias").send({ nombre: "X", clave: "X", horas: 1 })).status, 403);
    assert.equal((await c.delete(`/api/materias/${m1._id}`)).status, 403);
  }
  assert.equal((await alu.get("/api/docentes")).status, 403);
  assert.equal((await doc2.get("/api/docentes")).status, 200);
  assert.equal((await alu.get("/api/materias")).status, 200);

  // docente: calificaciones solo en sus materias
  const cal = { alumno: a1._id, periodo: "P1", calificacion: 9 };
  assert.equal((await doc2.post("/api/calificaciones").send({ ...cal, materia: m1._id })).status, 201);
  assert.equal((await doc2.post("/api/calificaciones").send({ ...cal, materia: m2._id })).status, 403);
  const ajena = (await admin.post("/api/calificaciones").send({ ...cal, materia: m2._id })).body;
  assert.equal((await doc2.put(`/api/calificaciones/${ajena._id}`).send({ calificacion: 10 })).status, 404);
  assert.equal((await doc2.delete(`/api/calificaciones/${ajena._id}`)).status, 404);
  assert.equal((await doc2.get(`/api/calificaciones/${ajena._id}`)).status, 404);
  const propia = (await doc2.get("/api/calificaciones")).body;
  assert.equal(propia.length, 1);
  // no puede mover una calificación propia a una materia ajena
  assert.equal((await doc2.put(`/api/calificaciones/${propia[0]._id}`).send({ materia: m2._id })).status, 403);
  assert.equal((await doc2.post("/api/asistencias").send({ alumno: a2._id, materia: m1._id, fecha: "2026-12-01", estado: "ausente" })).status, 201);
  assert.equal((await doc2.post("/api/asistencias").send({ alumno: a2._id, materia: m2._id, fecha: "2026-12-01", estado: "ausente" })).status, 403);
  // docente no modifica alumnos
  assert.equal((await doc2.put(`/api/alumnos/${a1._id}`).send({ carrera: "z" })).status, 403);
  assert.equal((await doc2.get("/api/alumnos")).body.length, 2);

  // alumno: solo ve lo propio y no escribe
  await admin.post("/api/calificaciones").send({ alumno: a2._id, materia: m1._id, periodo: "P1", calificacion: 5 });
  const mias = (await alu.get("/api/calificaciones")).body;
  assert.ok(mias.length >= 1 && mias.every((x) => x.alumno === a1._id));
  // intentar forzar filtro de otro alumno por query no funciona
  const forz = (await alu.get(`/api/calificaciones?alumno=${a2._id}`)).body;
  assert.ok(forz.every((x) => x.alumno === a1._id));
  assert.equal((await alu.get("/api/asistencias")).body.length, 0);
  assert.equal((await alu.get("/api/alumnos")).body.length, 1);
  assert.equal((await alu.get(`/api/alumnos/${a2._id}`)).status, 404);
  assert.equal((await alu.put(`/api/alumnos/${a1._id}`).send({ carrera: "z" })).status, 403);
  assert.equal((await alu.post("/api/calificaciones").send({ ...cal, materia: m1._id, periodo: "P9" })).status, 403);
  assert.equal((await alu.put(`/api/calificaciones/${mias[0]._id}`).send({ calificacion: 10 })).status, 403);

  // usuario eliminado pierde acceso aunque su token no haya expirado
  const tok = await login("alu1@x.com", "clave-alu-1");
  const uAlu = (await admin.get("/api/usuarios")).body.find((x) => x.correo === "alu1@x.com");
  await admin.delete(`/api/usuarios/${uAlu._id}`);
  assert.equal((await as(tok).get("/api/auth/me")).status, 401);
});

test("asistencias, usuarios y cascadas entre usuarios y registros", async () => {
  const admin = as(await login("adm@x.com", "clave-admin-1"));
  const d = (await admin.post("/api/docentes").send({ nombre: "DX", correo: "dx@x.com" })).body;
  const d2 = (await admin.post("/api/docentes").send({ nombre: "DY", correo: "dy@x.com" })).body;
  const m = (await admin.post("/api/materias").send({ nombre: "MX", clave: "X1", horas: 2, docente: d._id })).body;
  const mAjena = (await admin.post("/api/materias").send({ nombre: "MY", clave: "X2", horas: 2, docente: d2._id })).body;
  const al = (await admin.post("/api/alumnos").send({ nombre: "AX", correo: "ax@x.com", carrera: "c" })).body;
  const al2 = (await admin.post("/api/alumnos").send({ nombre: "AY", correo: "ay@x.com", carrera: "c" })).body;
  await admin.post("/api/usuarios").send({ correo: "dx@u.com", password: "clave-dx-123", rol: "docente", docente: d._id });
  await admin.post("/api/usuarios").send({ correo: "ax@u.com", password: "clave-ax-123", rol: "alumno", alumno: al._id });
  const doc = as(await login("dx@u.com", "clave-dx-123"));
  const alu = as(await login("ax@u.com", "clave-ax-123"));

  // docente registra, edita y elimina asistencias de su materia
  const a = (await doc.post("/api/asistencias").send({ alumno: al._id, materia: m._id, fecha: "2026-12-03", estado: "presente" })).body;
  assert.equal((await doc.put(`/api/asistencias/${a._id}`).send({ estado: "retardo" })).body.estado, "retardo");
  assert.equal((await doc.post("/api/asistencias").send({ alumno: al._id, materia: m._id, fecha: "2026-12-03", estado: "presente" })).status, 409);
  const ajena = (await admin.post("/api/asistencias").send({ alumno: al._id, materia: mAjena._id, fecha: "2026-12-03", estado: "ausente" })).body;
  assert.equal((await doc.delete(`/api/asistencias/${ajena._id}`)).status, 404);
  assert.equal((await doc.put(`/api/asistencias/${ajena._id}`).send({ estado: "presente" })).status, 404);

  // alumno ve solo sus asistencias y no puede escribir
  await admin.post("/api/asistencias").send({ alumno: al2._id, materia: m._id, fecha: "2026-12-04", estado: "ausente" });
  const mias = (await alu.get("/api/asistencias")).body;
  assert.equal(mias.length, 2);
  assert.ok(mias.every((x) => x.alumno === al._id));
  assert.equal((await alu.delete(`/api/asistencias/${a._id}`)).status, 403);
  assert.equal((await alu.post("/api/asistencias").send({ alumno: al._id, materia: m._id, fecha: "2026-12-09", estado: "presente" })).status, 403);

  // actualización de usuarios: rol inválido, duplicado y vínculo faltante
  const us = (await admin.get("/api/usuarios")).body.find((x) => x.correo === "ax@u.com");
  assert.equal((await admin.put(`/api/usuarios/${us._id}`).send({ rol: "root" })).status, 400);
  assert.equal((await admin.put(`/api/usuarios/${us._id}`).send({ correo: "dx@u.com" })).status, 409);
  assert.equal((await admin.put(`/api/usuarios/${us._id}`).send({ rol: "docente" })).status, 400);
  assert.equal((await admin.post("/api/usuarios").send({ correo: "z@u.com", password: "clave-zz-123", rol: "alumno", alumno: new mongoose.Types.ObjectId().toString() })).status, 400);

  // eliminar un alumno o docente elimina también su usuario (y su acceso)
  assert.equal((await admin.delete(`/api/alumnos/${al._id}`)).status, 200);
  assert.equal(await Usuario.countDocuments({ correo: "ax@u.com" }), 0);
  assert.equal((await alu.get("/api/auth/me")).status, 401);
  assert.equal((await admin.delete(`/api/docentes/${d._id}`)).status, 200);
  assert.equal(await Usuario.countDocuments({ correo: "dx@u.com" }), 0);
  assert.equal((await doc.get("/api/materias")).status, 401);
  assert.equal((await Materia.findById(m._id)).docente, undefined);
});