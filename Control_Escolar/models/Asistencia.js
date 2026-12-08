const mongoose = require("mongoose");

const AsistenciaSchema = new mongoose.Schema({
  alumno: { type: mongoose.Schema.Types.ObjectId, ref: "Alumno", required: true },
  materia: { type: mongoose.Schema.Types.ObjectId, ref: "Materia", required: true },
  fecha: { type: Date, required: true },
  estado: { type: String, enum: ["presente", "ausente", "retardo", "justificado"], required: true },
}, { timestamps: true });
AsistenciaSchema.index({ alumno: 1, materia: 1, fecha: 1 }, { unique: true });

module.exports = mongoose.model("Asistencia", AsistenciaSchema);
