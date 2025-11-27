# Backend Parqueadero JL

Backend en Node.js (Express) para la app Parqueadero JL, ahora con base de datos PostgreSQL.

## Funcionalidad
- Autenticación: registro, login (JWT), `GET /me`.
- Administración: listar usuarios, aprobar, borrar, resetear contraseña.
- Vehículos: subir Excel (`.xlsx`) o en base64 y buscar por placa.
- Configuración: guardar/leer URL de fondo.

## Rutas
- `POST /auth/register { name, email, password }`
- `POST /auth/login { email, password }` → `{ token, user }`
- `GET /me` (Bearer token)
- `GET /admin/users` (admin)
- `POST /admin/users/approve { email }` (admin)
- `DELETE /admin/users/:id` (admin)
- `POST /admin/reset-password { email, newPassword }` (admin)
- `POST /admin/vehicles/upload` (admin, `multipart/form-data` con `file`)
- `POST /admin/vehicles/upload-base64 { base64 }` (admin)
- `GET /vehicles?plate=ABC123` (o `q=ABC`)
- `GET /config`
- `POST /admin/config/background { url }` (admin)

## Arranque
```bash
# Instalar dependencias
npm --prefix parqueadero-server install

# Crear .env
cp parqueadero-server/.env.example parqueadero-server/.env
# Edita PORT, JWT_SECRET y define DATABASE_URL (Postgres)

# Levantar
npm --prefix parqueadero-server run dev
# Escucha en http://localhost:4000 por defecto
```

## Excel esperado
Columnas reconocidas (no sensibles a mayúsculas):
- `placa | plate | PLACA | Plate`
- `ingreso | Ingreso | INGRESO`
- `salida | Salida | SALIDA`
- `estado | Estado | ESTADO`

## Base de datos
- Usa PostgreSQL (Neon recomendado).
- Tablas: `users`, `vehicles`, `config` (se migran automáticamente al arrancar).

## Despliegue GRATIS (sin tarjeta)
1. Neon (DB):
   - Ve a https://neon.tech → Create Account → New Project.
   - Copia la cadena de conexión `postgresql://USER:PASSWORD@HOST:PORT/DB`.
2. Render (API):
   - Ve a https://render.com → Sign up → New Web Service.
   - Conecta este repo (o sube un repo con `parqueadero-server`).
   - Build Command: `npm install`
   - Start Command: `node index.js`
   - Env Vars: `PORT=4000`, `JWT_SECRET=<cualquiera>`, `DATABASE_URL=<de Neon>`.
   - Deploy y copia la URL (por ej. `https://parqueadero-jl.onrender.com`).
3. App Expo:
   - En `.env.development` / `.env.production` ajusta `EXPO_PUBLIC_API_URL` a la URL de Render.
   - Ejecuta `npm run web` o `expo run:android` y prueba login/búsqueda.

Notas:
- Se crea automáticamente un admin: `admin@admin` / `123456`.
- Si prefieres Vercel, también funciona con `serverless` usando `serverless-http`.