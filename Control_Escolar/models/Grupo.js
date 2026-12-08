const mongoose = require("mongoose");

const GrupoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  ciclo: { type: String, required: true, trim: true },
  tutor: { type: mongoose.Schema.Types.ObjectId, ref: "Docente" },
  materias: [{ type: mongoose.Schema.Types.ObjectId, ref: "Materia" }],
}, { timestamps: true });
GrupoSchema.index({ nombre: 1, ciclo: 1 }, { unique: true });

GrupoSchema.post("findOneAndDelete", async function (doc) {
  if (!doc) return;
  await mongoose.models.Alumno.updateMany({ grupo: doc._id }, { $unset: { grupo: 1 } });
});
module.exports = mongoose.model("Grupo", GrupoSchema);
