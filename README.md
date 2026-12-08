# EduControl — Plataforma Web de Administración y Control Escolar

**EduControl** es una aplicación web integral para digitalizar y centralizar los procesos académicos y administrativos de una institución educativa. Permite gestionar **alumnos, docentes, grupos, materias, asistencias y calificaciones** bajo una arquitectura cliente-servidor con persistencia en la nube (**MongoDB Atlas**) y control de acceso basado en roles (**RBAC**).

> **Nota:** EduControl es un prototipo funcional en evolución pensado para entornos académicos y demostración; antes de operar con datos sensibles en producción se recomienda configurar HTTPS, respaldos automatizados y políticas de red restrictivas en Atlas.

---

## Arquitectura y tecnologías

- **Frontend (`frontend/`)**: React 19 + Vite, diseño editorial responsivo, página de bienvenida institucional, tableros por perfil, anillos de progreso SVG, pase de lista grupal en un clic, exportación a CSV e impresión limpia de boletas/actas.
- **Backend (`Control_Escolar/`)**: Node.js + Express 5, API RESTful modular, cabeceras de seguridad (`helmet`) y límite de intentos de inicio de sesión (`express-rate-limit`).
- **Base de datos**: MongoDB Atlas con modelos Mongoose, índices de unicidad, validación de integridad referencial y limpieza en cascada.
- **Seguridad**: Contraseñas cifradas con `bcryptjs`, sesiones autenticadas mediante `jsonwebtoken` (JWT) y autorización verificada en servidor para tres perfiles (`admin`, `docente`, `alumno`).
- **Pruebas automatizadas**: Suite de integración con `node:test`, `supertest` y `mongodb-memory-server`.

---

## Estructura del repositorio

```text
.
├── Control_Escolar/          # Backend Node.js + Express + Mongoose
│   ├── controllers/          # Fábrica CRUD con validación de referencias y filtros seguros
│   ├── middleware/           # Autenticación JWT y reglas de alcance por rol
│   ├── models/               # Alumno, Docente, Grupo, Materia, Asistencia, Calificacion, Usuario
│   ├── routes/               # Rutas de autenticación (/api/auth) y recursos (/api/*)
│   ├── test/                 # Pruebas automatizadas de CRUD, roles, cascadas y seguridad
│   ├── .env.example          # Plantilla de variables de entorno
│   ├── app.js                # Configuración de la aplicación Express
│   ├── server.js             # Punto de entrada del servidor y conexión a MongoDB Atlas
│   ├── crearAdmin.js         # Script para registrar la primera cuenta de administrador
│   └── seedPruebas.js        # Script opcional para poblar datos y 3 roles de prueba
└── frontend/                 # Cliente web React + Vite
    ├── src/
    │   ├── Bienvenida.jsx    # Página de presentación previa al inicio de sesión
    │   ├── App.jsx           # Acceso institucional, barra lateral y navegación
    │   ├── Inicio.jsx        # Tableros diferenciados por rol (Control Escolar, Docente, Alumno)
    │   ├── Recurso.jsx       # Vistas de módulos (Tarjetas/Tabla, filtros, modales, pase grupal, CSV)
    │   ├── Iconos.jsx        # Iconografía vectorial y anillos de progreso SVG
    │   ├── config.js         # Metadatos curriculares y permisos de interfaz
    │   ├── api.js            # Cliente HTTP con inyección de token Bearer
    │   └── styles.css        # Sistema de diseño editorial
    └── vite.config.js        # Configuración de Vite con proxy de /api hacia localhost:3000
```

---

## Requisitos previos

1. **Node.js** `v18` o superior (probado en `v22`).
2. Una cuenta y clúster en **MongoDB Atlas**:
   - Obtén tu cadena de conexión (`MONGO_URI`).
   - En **Network Access** de Atlas, autoriza tu dirección IP actual para permitir la conexión desde tu equipo.

---

## Cómo iniciar la aplicación paso a paso

### 1. Clonar el repositorio

```bash
git clone https://github.com/luis245HD/Control_escolar.git
cd Control_escolar
```

### 2. Configurar y levantar el Backend (`Control_Escolar`)

1. Entra a la carpeta del servidor e instala sus dependencias:

   ```bash
   cd Control_Escolar
   npm install
   ```

2. Crea tu archivo `.env` a partir de `.env.example`:

   - En **PowerShell (Windows)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - En **macOS / Linux / Git Bash**:
     ```bash
     cp .env.example .env
     ```

3. Edita `Control_Escolar/.env` y coloca tu cadena real de MongoDB Atlas y un secreto JWT de **al menos 16 caracteres**:

   ```env
   MONGO_URI=mongodb+srv://tu_usuario:tu_password@cluster0.xxxxx.mongodb.net/educontrol?retryWrites=true&w=majority
   JWT_SECRET=escribe_aqui_una_clave_secreta_aleatoria_y_segura
   PORT=3000
   ```

4. **(Primera vez)** Crea usuarios para iniciar sesión:

   - **Opción A — Poblar datos y los 3 roles de demostración** (`admin`, `docente` y `alumno` con contraseñas generadas en consola):
     ```bash
     node seedPruebas.js
     ```
     *Guarda las contraseñas que se imprimen en la terminal, ya que se cifran con Bcrypt y solo se muestran al crearlas.*

   - **Opción B — Crear únicamente tu propio administrador**:
     - PowerShell:
       ```powershell
       $env:ADMIN_CORREO="admin@institucion.edu"; $env:ADMIN_PASSWORD="TuPasswordSegura123"; node crearAdmin.js
       ```
     - Bash:
       ```bash
       ADMIN_CORREO="admin@institucion.edu" ADMIN_PASSWORD="TuPasswordSegura123" node crearAdmin.js
       ```

5. Inicia el servidor backend:

   ```bash
   npm start
   ```
   El API quedará escuchando en `http://localhost:3000/api`.

---

### 3. Configurar y levantar el Frontend (`frontend`)

Abre **una segunda terminal** en la raíz del proyecto y ejecuta:

```bash
cd frontend
npm install
npm run dev
```

Abre en tu navegador la URL que indique Vite (por defecto **http://localhost:5173**).
Verás primero la **página de bienvenida de EduControl** y, al pulsar **Iniciar sesión**, podrás autenticarte con cualquiera de los perfiles creados.

> En modo desarrollo, Vite redirige automáticamente las peticiones `/api` hacia `http://localhost:3000`, evitando conflictos de CORS.

---

## Perfiles y permisos del sistema

| Rol | Alcance dentro de EduControl |
| --- | --- |
| **`admin`** *(Control Escolar)* | Acceso total: CRUD de alumnos, docentes, grupos, materias, asistencias, calificaciones y administración de cuentas de usuario. |
| **`docente`** *(Personal Docente)* | Lectura de alumnos, docentes, grupos y materias; registro, edición, pase de lista grupal y baja de **asistencias y calificaciones únicamente en sus materias asignadas**. |
| **`alumno`** *(Estudiante)* | Acceso exclusivo de lectura a su propio expediente, su boleta de calificaciones, su historial de asistencias e impresión de kárdex. |

---

## Ejecutar pruebas automatizadas y compilación

- **Pruebas de integración del backend** (usa MongoDB en memoria, no modifica tus datos de Atlas):
  ```bash
  cd Control_Escolar
  npm test
  ```

- **Compilar el frontend para producción** (genera `frontend/dist/`):
  ```bash
  cd frontend
  npm run build
  ```

---

## Principales endpoints de la API REST

Todas las rutas (excepto `POST /api/auth/login`) requieren cabecera `Authorization: Bearer <token>`:

- `POST /api/auth/login` — Inicio de sesión y emisión de JWT.
- `GET /api/auth/me` — Perfil del usuario autenticado.
- `/api/alumnos` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/docentes` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/grupos` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/materias` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/asistencias` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/calificaciones` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- `/api/usuarios` — `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id` *(solo `admin`)*


---

## Despliegue en Render

El repositorio ya está configurado para publicarse en **Render** en un solo servicio web (Express sirve tanto `/api` como la compilación `frontend/dist/`) e incluye [`render.yaml`](./render.yaml) y soporte de proxy (`trust proxy`).

1. En **MongoDB Atlas → Network Access → Add IP Address**, autoriza las IPs de salida de tu servicio de Render (o `0.0.0.0/0` para entornos de práctica académica).
2. Entra a [render.com](https://render.com), pulsa **New + → Web Service** (o **Blueprint** para leer `render.yaml` automáticamente) y conecta el repositorio `luis245HD/Control_escolar`.
3. Si eliges **Web Service** manual, usa esta configuración:
   - **Runtime**: `Node`
   - **Build Command**:
     ```bash
     npm --prefix frontend install --include=dev && npm --prefix frontend run build && npm --prefix Control_Escolar install
     ```
   - **Start Command**:
     ```bash
     npm --prefix Control_Escolar start
     ```
4. En **Environment Variables** agrega:
   - `MONGO_URI` = tu cadena de conexión de MongoDB Atlas.
   - `JWT_SECRET` = una cadena aleatoria segura de mínimo 16 caracteres.
   - `NODE_ENV` = `production`
5. Pulsa **Deploy Web Service**. Al terminar, la URL `https://<tu-servicio>.onrender.com` abrirá directamente EduControl conectado a Atlas.
