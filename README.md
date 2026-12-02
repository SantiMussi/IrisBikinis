# Iris Bikinis

E-commerce de Iris Bikinis: Next.js 16 (App Router) + TypeScript + MySQL/MariaDB (Drizzle ORM).

- Arquitectura y modelo de datos: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Dirección visual: [docs/DESIGN.md](docs/DESIGN.md)

## Correr en local

Requisitos: Node.js 22 y una base MySQL 8 o MariaDB 10.11+ (local o remota).

```bash
npm install
cp .env.example .env          # completá DATABASE_URL y SESSION_SECRET
npm run db:migrate            # crea las tablas
npm run db:seed               # configuración por defecto y categorías base
npm run admin:create -- --email tu@mail.com --name "Tu nombre"
npm run dev
```

- Tienda: http://localhost:3000
- Panel: http://localhost:3000/admin

Para generar un `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run db:generate` | Genera una migración nueva a partir de `src/server/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Datos iniciales (no pisa lo existente) |
| `npm run admin:create` | Crea o actualiza el usuario de la dueña |
| `npm test` | Tests (Vitest) |
| `npm run typecheck` / `npm run lint` | Chequeos estáticos |

## Despliegue
La guía de Hostinger se completa en la Fase 6.
