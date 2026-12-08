const mongoose = require("mongoose");

const DocenteSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  correo: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  especialidad: { type: String, trim: true },
}, { timestamps: true });

// Limpieza de referencias al eliminar un docente.
DocenteSchema.post("findOneAndDelete", async function (doc) {
  if (!doc) return;
  const m = mongoose.models;
  await m.Materia.updateMany({ docente: doc._id }, { $unset: { docente: 1 } });
  await m.Grupo.updateMany({ tutor: doc._id }, { $unset: { tutor: 1 } });
  await m.Usuario?.deleteMany({ docente: doc._id });
});
module.exports = mongoose.model("Docente", DocenteSchema);
