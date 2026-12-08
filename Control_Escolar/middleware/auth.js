const jwt = require("jsonwebtoken");
const Usuario = require("../models/Usuario");
const Materia = require("../models/Materia");

function secreto() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    throw new Error("JWT_SECRET no configurado (mínimo 16 caracteres)");
  }
  return process.env.JWT_SECRET;
}

const firmar = (u) => jwt.sign({ id: u._id }, secreto(), { expiresIn: process.env.JWT_EXPIRES || "8h" });

// Verifica el token y carga al usuario vigente desde la base (un usuario borrado pierde acceso).
async function autenticar(req, res, next) {
  try {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m) return res.status(401).json({ mensaje: "Autenticación requerida" });
    const { id } = jwt.verify(m[1], secreto());
    const user = await Usuario.findById(id);
    if (!user) return res.status(401).json({ mensaje: "Usuario no válido" });
    req.user = user;
    next();
  } catch (e) {
    if (e.name === "JsonWebTokenError" || e.name === "TokenExpiredError") {
      return res.status(401).json({ mensaje: "Token inválido o expirado" });
    }
    next(e);
  }
}

const permitir = (...roles) => (req, res, next) =>
  roles.includes(req.user.rol) ? next() : res.status(403).json({ mensaje: "No tienes permiso para esta acción" });

// Restringe asistencias/calificaciones:
//  alumno  -> solo lectura de lo propio
//  docente -> lectura y escritura solo de sus materias
//  admin   -> todo
async function alcanceAcademico(req, res, next) {
  try {
    const { rol } = req.user;
    if (rol === "admin") return next();
    if (rol === "alumno") {
      if (req.method !== "GET") return res.status(403).json({ mensaje: "No tienes permiso para esta acción" });
      req.filtroExtra = { alumno: req.user.alumno };
      return next();
    }
    const ids = (await Materia.find({ docente: req.user.docente }, "_id")).map((m) => m._id.toString());
    req.filtroExtra = { materia: { $in: ids } };
    if (req.method === "POST" || req.method === "PUT") {
      // Solo puede escribir sobre materias propias (la existente se protege con filtroExtra).
      if (req.method === "POST" && !ids.includes(String(req.body.materia))) {
        return res.status(403).json({ mensaje: "La materia no te pertenece" });
      }
      if (req.body.materia !== undefined && !ids.includes(String(req.body.materia))) {
        return res.status(403).json({ mensaje: "La materia no te pertenece" });
      }
    }
    next();
  } catch (e) { next(e); }
}

// Alumnos: el rol alumno solo ve su propio registro; no escribe.
function alcanceAlumnos(req, res, next) {
  const { rol } = req.user;
  if (rol === "alumno") {
    if (req.method !== "GET") return res.status(403).json({ mensaje: "No tienes permiso para esta acción" });
    req.filtroExtra = { _id: req.user.alumno };
  } else if (rol === "docente" && req.method !== "GET") {
    return res.status(403).json({ mensaje: "No tienes permiso para esta acción" });
  }
  next();
}

module.exports = { firmar, autenticar, permitir, alcanceAcademico, alcanceAlumnos };
