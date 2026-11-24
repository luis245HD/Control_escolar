# BASE DE CONOCIMIENTO – Errores MongoDB Atlas / Node.js

## Análisis de casos simulados

### Caso 1 – `bad auth : authentication failed`
- **Causa probable:** usuario o contraseña incorrectos (o caracteres especiales sin codificar en la URI, o usuario inexistente en Atlas).
- **Dónde revisar:** Atlas → *Database Access* (usuario, contraseña, privilegios) y la URI en el archivo `.env` / código.
- **Solución:** restablecer/actualizar la contraseña en Atlas, copiarla correctamente en la URI (codificar caracteres especiales con `encodeURIComponent`, p. ej. `@` → `%40`) y reiniciar la aplicación.

### Caso 2 – `Could not connect to any servers in your MongoDB Atlas cluster`
- **Componente que falla:** la conexión de red entre la aplicación y el clúster (acceso de red/IP), no las credenciales.
- **Qué verificar en Atlas:** *Network Access* → que la IP actual esté en la lista de IPs permitidas; que el clúster esté activo (no pausado); el nombre/host del clúster en la URI.
- **Corrección:** agregar la IP actual (o `0.0.0.0/0` solo en desarrollo), reanudar el clúster si está pausado, revisar firewall/VPN/internet y probar de nuevo.

### Caso 3 – `Cannot find module 'mongoose'`
- **Significado:** Node.js no encuentra el paquete `mongoose` porque no está instalado en `node_modules` o se ejecuta desde otra carpeta.
- **Comando:** `npm install mongoose` (o `npm install` si ya está en `package.json`).
- **Prevención:** usar `npm install --save mongoose` para registrarlo en `package.json`, ejecutar `npm install` tras clonar el proyecto, no subir `node_modules` al repositorio (usar `.gitignore`) y ejecutar la app desde la carpeta correcta.

### Caso 4 – `Invalid scheme, expected connection string to start with "mongodb://" or "mongodb+srv://"`
- **Dónde está el error:** en la cadena de conexión (URI): está mal escrita, vacía, `undefined` (variable de entorno no cargada) o con espacios/comillas.
- **Qué corregir:** que comience con `mongodb+srv://` (Atlas) o `mongodb://`, sin espacios ni comillas extra; asegurar que `dotenv` esté cargado (`require('dotenv').config()`) y el nombre de la variable coincida.
- **Cómo verificar la URI:** `console.log(process.env.MONGO_URI)` (sin exponerla en producción), copiarla de Atlas → *Connect → Drivers*, y probarla con `mongosh "<URI>"` o MongoDB Compass.

---

## Registros de la base de conocimiento

### Registro 1
- **Fecha:** 17/11/2026
- **Error:** authentication failed
- **Síntomas:** No conecta a Atlas.
- **Causa:** Contraseña incorrecta.
- **Solución:** Actualizar credenciales.

### Registro 2
- **Fecha:** 17/11/2026
- **Error:** Could not connect to any servers in your MongoDB Atlas cluster
- **Síntomas:** Tiempo de espera agotado; la aplicación no logra conectarse al clúster.
- **Causa:** IP no autorizada, clúster pausado o problema de red.
- **Solución:** Agregar la IP en Network Access, reanudar el clúster y verificar red/firewall.

### Registro 3
- **Fecha:** 17/11/2026
- **Error:** Cannot find module 'mongoose'
- **Síntomas:** La aplicación se detiene al iniciar con error de módulo no encontrado.
- **Causa:** Dependencia no instalada.
- **Solución:** Ejecutar `npm install mongoose` y registrar la dependencia en `package.json`.

### Registro 4
- **Fecha:** 17/11/2026
- **Error:** Invalid scheme, expected connection string to start with "mongodb://" or "mongodb+srv://"
- **Síntomas:** Falla inmediata al llamar a `mongoose.connect()`.
- **Causa:** URI mal formada, vacía o variable de entorno no cargada.
- **Solución:** Corregir la URI para que inicie con `mongodb+srv://` o `mongodb://` y verificar `.env`/`dotenv`.

### Registro 5
- **Fecha:** 17/11/2026
- **Error:** IP not whitelisted
- **Síntomas:** No conecta a Atlas; mensaje indicando que la IP no está en la lista de acceso.
- **Causa:** La IP del equipo no está registrada en Network Access de Atlas (la IP pública cambió).
- **Solución:** Atlas → Network Access → *Add IP Address* → agregar la IP actual (o `0.0.0.0/0` solo en desarrollo).

### Registro 6
- **Fecha:** 17/11/2026
- **Error:** Cannot find module
- **Síntomas:** Node.js indica que no encuentra un módulo (`Error: Cannot find module 'x'`).
- **Causa:** Paquete no instalado, `node_modules` ausente o ruta relativa incorrecta.
- **Solución:** Ejecutar `npm install` (o `npm install <paquete>`) y revisar rutas de `require`/`import`.
