const express = require("express");
const crud = require("../controllers/crud");
const { autenticar, permitir, alcanceAcademico, alcanceAlumnos } = require("../middleware/auth");
const Alumno = require("../models/Alumno");
const Docente = require("../models/Docente");
const Grupo = require("../models/Grupo");
const Materia = require("../models/Materia");
const Asistencia = require("../models/Asistencia");
const Calificacion = require("../models/Calificacion");
const Usuario = require("../models/Usuario");

const router = express.Router();
router.use(autenticar);

const ESCRITURA = ["POST", "PUT", "DELETE"];

// lectura: roles que pueden hacer GET; escritura: solo admin. extra: middleware de alcance.
function montar(ruta, Model, refs, { lectura, extra }) {
  const c = crud(Model, refs);
  const pre = extra ? [extra] : [
    (req, res, next) => (ESCRITURA.includes(req.method) ? permitir("admin")(req, res, next) : permitir(...lectura)(req, res, next)),
  ];
  router.get(`/${ruta}`, pre, c.listar);
  router.post(`/${ruta}`, pre, c.crear);
  router.get(`/${ruta}/:id`, pre, c.obtener);
  router.put(`/${ruta}/:id`, pre, c.actualizar);
  router.delete(`/${ruta}/:id`, pre, c.eliminar);
}

montar("alumnos", Alumno, { grupo: Grupo }, { extra: alcanceAlumnos });
montar("docentes", Docente, {}, { lectura: ["admin", "docente"] });
montar("grupos", Grupo, { tutor: Docente, materias: Materia }, { lectura: ["admin", "docente", "alumno"] });
montar("materias", Materia, { docente: Docente }, { lectura: ["admin", "docente", "alumno"] });
montar("asistencias", Asistencia, { alumno: Alumno, materia: Materia }, { extra: alcanceAcademico });
montar("calificaciones", Calificacion, { alumno: Alumno, materia: Materia }, { extra: alcanceAcademico });

// Usuarios: solo admin. La actualización usa save() para cifrar la contraseña.
const u = crud(Usuario, { docente: Docente, alumno: Alumno });
router.use("/usuarios", permitir("admin"));
router.get("/usuarios", u.listar);
router.post("/usuarios", u.crear);
router.get("/usuarios/:id", u.obtener);
router.delete("/usuarios/:id", u.eliminar);
router.put("/usuarios/:id", async (req, res, next) => {
  try {
    const user = await Usuario.findById(req.params.id).select("+password");
    if (!user) return res.status(404).json({ mensaje: "No encontrado" });
    for (const k of ["correo", "password", "rol", "docente", "alumno"]) {
      if (req.body[k] !== undefined) user[k] = req.body[k];
    }
    await user.save();
    res.json(user);
  } catch (e) {
    if (e.name === "ValidationError") return res.status(400).json({ mensaje: e.message });
    if (e.name === "CastError") return res.status(400).json({ mensaje: "Identificador o valor inválido" });
    if (e.code === 11000) return res.status(409).json({ mensaje: "Registro duplicado" });
    next(e);
  }
});

module.exports = router;
