# De aquí pa’ allá — aplicación full stack

Sitio de pedidos y entregas locales en bicicleta. El proyecto combina una interfaz Angular, una API serverless en Cloudflare Pages Functions y una base de datos D1.

**Demo:** https://de-aqui-pa-alla.pages.dev  
**Repositorio:** https://github.com/luiangelsb26/de-aqui-pa-alla-fullstack  
**Caso de portafolio:** [PORTAFOLIO.md](PORTAFOLIO.md)  
**Panel privado:** https://de-aqui-pa-alla.pages.dev/admin

## Funcionalidades

- Formulario Angular en tres pasos con validación de celular de nueve dígitos y enlaces de Maps obligatorios.
- API `POST /api/orders` valida y guarda una solicitud con estado inicial `received`.
- Luego de guardar, abre WhatsApp con el resumen y un identificador de pedido.
- Panel `/admin` con acceso por contraseña, sesión firmada en cookie `HttpOnly`, filtro, detalle de Maps y actualización de estado.
- Estados de operación: recibido, cotizado, aprobado, en camino, entregado y cancelado.
- Consultas preparadas en D1, validación de entrada, protección de mutaciones por origen y rechazo de acceso al panel sin sesión.
- Diseño adaptable a celular y escritorio, preguntas frecuentes y botón flotante para volver al inicio al desplazarse.
- Promoción de lanzamiento, publicidad descargable/visualizable y contacto directo por WhatsApp.

## Tecnologías y arquitectura

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Frontend | Angular standalone + TypeScript | Sitio comercial, formulario guiado, validaciones, navegación y panel |
| Backend | Cloudflare Pages Functions | API HTTP y sesiones de administración |
| Persistencia | Cloudflare D1 (SQLite) | Pedidos, datos de contacto, enlaces de Maps, estado y fechas |
| Publicación | Cloudflare Pages + Wrangler | Assets estáticos, Functions, bindings y despliegue |

```text
Navegador ── Angular ── POST /api/orders ── Pages Function ── D1
    │                                          │
    └── /admin ── sesión firmada ── API protegida ── actualizar estado
```

## Desarrollo local

Necesitas Node.js compatible con la versión de Angular del proyecto.

```bash
npm ci
npm start
```

Para compilar el frontend:

```bash
npm run build
```

Para ejecutar frontend, API y D1 localmente:

```bash
Copy-Item .dev.vars.example .dev.vars
npm run build
npm run dev:cloudflare
```

Edita `.dev.vars` y cambia los valores de ejemplo. Wrangler aplica la migración local desde `migrations/`; la base local se conserva en `.wrangler/` y no comparte datos con producción.

## Preparar producción en Cloudflare

El despliegue de Pages Functions requiere Wrangler; la carga manual de archivos desde el dashboard no publica Functions.

1. Autentícate con Cloudflare:

   ```bash
   npx wrangler login
   ```

2. Crea la base de datos y copia el `database_id` que devuelve el comando en `wrangler.toml`:

   ```bash
   npx wrangler d1 create de-aqui-pa-alla-orders
   ```

3. Aplica la migración:

   ```bash
   npm run db:migrate:remote
   ```

4. Crea una contraseña larga para el panel y un secreto de sesión distinto. Los comandos solicitan cada valor sin guardarlo en el código:

   ```bash
   npx wrangler pages secret put ADMIN_PASSWORD --project-name de-aqui-pa-alla
   npx wrangler pages secret put ADMIN_SESSION_SECRET --project-name de-aqui-pa-alla
   ```

5. Compila y publica:

   ```bash
   npm run build
   npm run deploy
   ```

Configura ambos secretos en el entorno de producción antes de usar el panel. Nunca agregues contraseñas, sesiones ni archivos `.dev.vars` al repositorio. En PowerShell de Windows, usa `npx.cmd` si la política local bloquea el shim `npx.ps1`.

## Datos y privacidad

El formulario explica que la solicitud se guarda para gestionar la cotización y que también se prepara un mensaje de WhatsApp. La API solo guarda los campos necesarios para atender el pedido. El panel limita la consulta y actualización de pedidos a una sesión autenticada; las direcciones y el celular no se incluyen en respuestas públicas.

El responsable del servicio debe revisar periódicamente los pedidos y eliminar de D1 los que ya no necesite. No introduzcas datos de tarjetas ni contraseñas en el formulario.

## Estructura

```text
functions/api/               API pública y endpoints privados
migrations/                  Esquema versionado de D1
src/app/                     Componentes Angular
public/                      Rutas SPA, favicon y assets propios
publicidad-de-aqui-pa-alla.png  Publicidad del servicio
wrangler.toml                Proyecto Pages, binding D1 y migraciones
```

## Licencia

Proyecto demostrativo de portafolio. El contenido de marca y la publicidad corresponden al servicio “De aquí pa’ allá”.

