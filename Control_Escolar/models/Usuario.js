const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UsuarioSchema = new mongoose.Schema({
  correo: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  password: { type: String, required: true, minlength: 8, select: false },
  rol: { type: String, enum: ["admin", "docente", "alumno"], required: true },
  docente: { type: mongoose.Schema.Types.ObjectId, ref: "Docente" },
  alumno: { type: mongoose.Schema.Types.ObjectId, ref: "Alumno" },
}, { timestamps: true });

// Un docente/alumno debe estar vinculado a su registro.
UsuarioSchema.pre("validate", function () {
  if (this.rol === "docente" && !this.docente) this.invalidate("docente", "Requerido para rol docente");
  if (this.rol === "alumno" && !this.alumno) this.invalidate("alumno", "Requerido para rol alumno");
});

// Cifra la contraseña (bcrypt) solo cuando cambia.
UsuarioSchema.pre("save", async function () {
  if (this.isModified("password")) this.password = await bcrypt.hash(this.password, 10);
});

UsuarioSchema.methods.verificarPassword = function (plano) {
  return bcrypt.compare(plano, this.password);
};

UsuarioSchema.set("toJSON", { transform: (_d, r) => { delete r.password; return r; } });

module.exports = mongoose.model("Usuario", UsuarioSchema);
