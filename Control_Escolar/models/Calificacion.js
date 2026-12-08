const mongoose = require("mongoose");

const CalificacionSchema = new mongoose.Schema({
  alumno: { type: mongoose.Schema.Types.ObjectId, ref: "Alumno", required: true },
  materia: { type: mongoose.Schema.Types.ObjectId, ref: "Materia", required: true },
  periodo: { type: String, required: true, trim: true },
  calificacion: { type: Number, required: true, min: 0, max: 10 },
}, { timestamps: true });
CalificacionSchema.index({ alumno: 1, materia: 1, periodo: 1 }, { unique: true });

module.exports = mongoose.model("Calificacion", CalificacionSchema);
