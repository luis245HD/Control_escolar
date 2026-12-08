const mongoose = require("mongoose");

const AlumnoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  correo: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  carrera: { type: String, required: true, trim: true },
  grupo: { type: mongoose.Schema.Types.ObjectId, ref: "Grupo" },
}, { timestamps: true });

// Al eliminar un alumno se borran sus asistencias, calificaciones y su usuario.
AlumnoSchema.post("findOneAndDelete", async function (doc) {
  if (!doc) return;
  const m = mongoose.models;
  await m.Asistencia.deleteMany({ alumno: doc._id });
  await m.Calificacion.deleteMany({ alumno: doc._id });
  await m.Usuario?.deleteMany({ alumno: doc._id });
});
module.exports = mongoose.model("Alumno", AlumnoSchema);
