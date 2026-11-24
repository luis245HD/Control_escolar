const mongoose = require("mongoose");

const CalificacionSchema = new mongoose.Schema({
    alumno: String,
    materia: String,
    calificacion: Number
});

module.exports = mongoose.model("Calificacion", CalificacionSchema);
