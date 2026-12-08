const mongoose = require("mongoose");

const MateriaSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  clave: { type: String, required: true, unique: true, trim: true, uppercase: true },
  horas: { type: Number, required: true, min: 1 },
  docente: { type: mongoose.Schema.Types.ObjectId, ref: "Docente" },
}, { timestamps: true });

// Al eliminar una materia se retiran de grupos y se borran sus asistencias y calificaciones.
MateriaSchema.post("findOneAndDelete", async function (doc) {
  if (!doc) return;
  const m = mongoose.models;
  await m.Grupo.updateMany({ materias: doc._id }, { $pull: { materias: doc._id } });
  await m.Asistencia.deleteMany({ materia: doc._id });
  await m.Calificacion.deleteMany({ materia: doc._id });
});
module.exports = mongoose.model("Materia", MateriaSchema);
