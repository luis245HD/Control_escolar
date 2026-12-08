// Crea datos y usuarios de PRUEBA (correos @prueba.edu). Idempotente.
// Uso: node seedPruebas.js   (las contraseñas se generan y se muestran una sola vez)
require("dotenv").config();
const crypto = require("crypto");
const mongoose = require("mongoose");
const Usuario = require("./models/Usuario");
const Docente = require("./models/Docente");
const Alumno = require("./models/Alumno");
const Materia = require("./models/Materia");
const Grupo = require("./models/Grupo");

const pass = () => crypto.randomBytes(9).toString("base64url");
const upsert = async (Model, filtro, datos) => (await Model.findOne(filtro)) || Model.create(datos);

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const docA = await upsert(Docente, { correo: "docente@prueba.edu" }, { nombre: "Docente Prueba", correo: "docente@prueba.edu", especialidad: "Matemáticas" });
  const docB = await upsert(Docente, { correo: "docente2@prueba.edu" }, { nombre: "Docente Prueba 2", correo: "docente2@prueba.edu" });
  const m1 = await upsert(Materia, { clave: "PRU-MAT" }, { nombre: "Matemáticas (prueba)", clave: "PRU-MAT", horas: 4, docente: docA._id });
  const m2 = await upsert(Materia, { clave: "PRU-HIS" }, { nombre: "Historia (prueba)", clave: "PRU-HIS", horas: 3, docente: docB._id });
  const g = await upsert(Grupo, { nombre: "PRUEBA-1A", ciclo: "2026" }, { nombre: "PRUEBA-1A", ciclo: "2026", tutor: docA._id, materias: [m1._id, m2._id] });
  const al1 = await upsert(Alumno, { correo: "alumno@prueba.edu" }, { nombre: "Alumno Prueba", correo: "alumno@prueba.edu", carrera: "General", grupo: g._id });
  await upsert(Alumno, { correo: "alumno2@prueba.edu" }, { nombre: "Alumno Prueba 2", correo: "alumno2@prueba.edu", carrera: "General", grupo: g._id });

  const usuarios = [
    { correo: "admin@prueba.edu", rol: "admin" },
    { correo: "docente@prueba.edu", rol: "docente", docente: docA._id },
    { correo: "alumno@prueba.edu", rol: "alumno", alumno: al1._id },
  ];
  for (const u of usuarios) {
    if (await Usuario.exists({ correo: u.correo })) { console.log(`${u.correo}: ya existía (contraseña sin cambios)`); continue; }
    const password = pass();
    await Usuario.create({ ...u, password });
    console.log(`${u.rol.padEnd(8)} ${u.correo}  contraseña: ${password}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
