const express = require("express");
const Usuario = require("../models/Usuario");
const { firmar, autenticar } = require("../middleware/auth");

const rateLimit = require("express-rate-limit");

const router = express.Router();

// Límite de intentos de login por IP (configurable con LOGIN_MAX y LOGIN_VENTANA_MIN).
const limitarLogin = rateLimit({
  windowMs: Number(process.env.LOGIN_VENTANA_MIN || 15) * 60 * 1000,
  limit: Number(process.env.LOGIN_MAX || 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: "Demasiados intentos, inténtalo más tarde" },
});

router.post("/login", limitarLogin, async (req, res, next) => {
  try {
    const { correo, password } = req.body || {};
    if (typeof correo !== "string" || typeof password !== "string") {
      return res.status(400).json({ mensaje: "correo y password son obligatorios" });
    }
    const user = await Usuario.findOne({ correo: correo.toLowerCase().trim() }).select("+password");
    // Mismo mensaje para usuario inexistente o contraseña incorrecta.
    if (!user || !(await user.verificarPassword(password))) {
      return res.status(401).json({ mensaje: "Credenciales inválidas" });
    }
    res.json({ token: firmar(user), usuario: user });
  } catch (e) { next(e); }
});

router.get("/me", autenticar, (req, res) => res.json(req.user));

module.exports = router;
