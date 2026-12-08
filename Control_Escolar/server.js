require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Conexión exitosa a MongoDB Atlas");
    app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}/api`));
  })
  .catch((err) => { console.error("Error de conexión:", err.message); process.exit(1); });
