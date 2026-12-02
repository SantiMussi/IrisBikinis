# Arquitectura

## Hosting
- Hostinger **Business** o **Cloud**. Las apps web de Node.js no están en el plan Premium.
- Hostinger corta los requests a los 120 s y no admite procesos en segundo plano, así que los jobs corren con el **cron de hPanel**.
- Node 22 LTS. Los archivos subidos van a `STORAGE_DIR`, fuera del build, porque un redeploy puede borrarlos.

## Stack
| Capa | Elección |
|---|---|
| App | Next.js App Router. Tienda con ISR; admin y API con SSR y Route Handlers |
| DB | MySQL 8 + Drizzle ORM + drizzle-kit (migraciones) |
| Auth admin | Sesiones guardadas en la DB, cookie httpOnly, contraseñas con argon2 (`bcryptjs` si no compila) |
| Validación | Zod, compartido entre cliente y servidor |
| Pagos | Interfaz `PaymentProvider`. Por ahora solo `BankTransferProvider`; Mercado Pago después |
| Mails | Nodemailer (SMTP) + React Email |
| Jobs | El cron de hPanel llama a `POST /api/cron/expire-orders` con `CRON_SECRET`, y además se expira en el momento cuando se lee |
| Tests | Vitest (unitarios) + integración contra MySQL |

## Reglas
- Precios, stock y totales se calculan **siempre** en el servidor.
- Los montos son enteros en ARS, sin decimales.
- El stock se reserva dentro de una transacción con `SELECT … FOR UPDATE`, sin sobreventa.

## Modelo de datos (flexible por producto)
```
Category, Collection (M:N Product)
Product          slug, name, kind(TOP|BOTTOM|ONE_PIECE|SET|OTHER), price, status, seo
ProductOption    productId, name ("Talle", "Color", …), position          ← ejes libres por producto
OptionValue      optionId, label, swatchHex?, position
Variant          productId, sku, priceOverride?, stock, reserved
VariantValue     variantId, optionValueId                                  ← combinación
ProductImage     productId, optionValueId? (foto por color), url, alt, position
SizeGuide        productId, tabla JSON (opcional)
SetComponent     setId, componentId                                        ← conjunto armado con partes
Order            number IRIS-XXXXX, status, cliente, dirección, entrega, totales, expiresAt, tracking, notas
OrderItem        orderId, variantId, snapshot del nombre y las opciones, unitPrice, qty
PaymentProof     orderId, path, mime, size
OrderEvent       historial de estados
Setting          key/value JSON (banco, envíos, horas de reserva, textos, redes, WhatsApp)
AdminUser, Session, RateLimit
```
Un conjunto puede ser:
1. un producto `SET` con variantes y stock propios, o
2. un producto `SET` armado con un top y un bottom (`SetComponent`), donde la clienta elige talle y color de cada parte y el stock se descuenta de las partes.

La dueña elige el modo para cada conjunto.

## Carpetas
```
src/app/(store)   tienda pública
src/app/admin     panel
src/app/api       cron, uploads, comprobantes
src/server        db, services (pricing, stock, orders), payments, mail, auth
src/components    ui, store, admin
tests/
```
