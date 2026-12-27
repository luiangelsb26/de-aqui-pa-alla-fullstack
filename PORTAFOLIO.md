# Caso de portafolio · De aquí pa’ allá

> Aplicación web full stack para solicitar compras y entregas locales en bicicleta.

**Demo en producción:** [de-aqui-pa-alla.pages.dev](https://de-aqui-pa-alla.pages.dev/) · **Código:** [GitHub](https://github.com/luiangelsb26/de-aqui-pa-alla-fullstack)

![Publicidad de De aquí pa’ allá, servicio de reparto en bicicleta](https://de-aqui-pa-alla.pages.dev/publicidad-de-aqui-pa-alla.png)

## Resumen

De aquí pa’ allá transforma una solicitud de mandado en un flujo digital completo. La persona describe el encargo, comparte los puntos exactos de recojo y entrega mediante Google Maps, y prepara una consulta en WhatsApp. La solicitud también queda registrada en una base de datos para que el operador pueda revisarla y seguir su estado desde un panel privado.

El producto se diseñó alrededor de las limitaciones reales de un reparto individual en bicicleta: prioriza encargos ligeros, pide información de tamaño y peso, permite revisar la ruta y deja la tarifa acordada antes de iniciar.

## Problema y solución

Coordinar pedidos por mensajes sueltos deja datos importantes dispersos: qué comprar, dónde recogerlo, a qué dirección llevarlo y para cuándo se necesita. El formulario guiado reúne esos datos de forma ordenada, valida la información necesaria y envía la consulta a WhatsApp después de guardar el registro.

La solución combina una página pública de servicio con una API y un panel administrativo privado, usando Cloudflare Pages para publicar la interfaz y ejecutar las funciones del backend.

## Funcionalidades

### Experiencia pública

- Página en español con información del servicio, promoción, tipos de encargos que caben en bicicleta, proceso de atención y preguntas frecuentes.
- Diseño adaptable para celular y escritorio, navegación por secciones y botón flotante que aparece al bajar para volver suavemente al inicio.
- Formulario de cotización en tres pasos con validación progresiva.
- Celular limitado a nueve dígitos y campos obligatorios para tienda o punto de recojo, destino y enlaces de Maps de ambos puntos.
- Vista previa de los enlaces de Maps para abrir cada ubicación y verificarla antes de continuar.
- Selección de tipo de encargo, fecha, tamaño y peso aproximado, más detalle libre del pedido.
- Consentimiento explícito antes de guardar la solicitud.
- Al enviar: registra el pedido en D1 y prepara un mensaje con el resumen y el identificador para que la persona lo revise y lo envíe por WhatsApp.

### Panel privado

- Acceso por contraseña configurada como secreto de Cloudflare.
- Cookie de sesión `HttpOnly`, `SameSite=Strict`, con firma HMAC-SHA-256 y vencimiento de 12 horas.
- Lista de solicitudes recientes, filtro por estado, consulta de detalles y accesos directos a los mapas de recojo y entrega.
- Actualización del estado operativo y cierre de sesión.
- Estados soportados: recibido, cotizado, aprobado, en camino, entregado y cancelado.
- Sin sesión válida, las rutas administrativas devuelven `401`; si faltan secretos, el inicio de sesión informa que la administración no está configurada.

## Flujo funcional

```text
Cliente completa el formulario
        ↓
Angular valida los datos y los dos enlaces de Maps
        ↓
POST /api/orders valida origen y contenido
        ↓
Cloudflare D1 registra el pedido con estado received
        ↓
Se prepara el resumen de WhatsApp y el cliente confirma el envío
        ↓
Operador revisa el pedido en /admin y actualiza su estado
```

## Especificación técnica

| Parte | Implementación | Función |
| --- | --- | --- |
| Aplicación | Angular standalone, TypeScript, Angular Forms | Página pública, formulario en pasos y dashboard |
| Estilos | CSS adaptable, variables de color, estados de foco y movimiento reducido | Diseño responsive y accesible por teclado |
| API pública | Cloudflare Pages Function `POST /api/orders` | Valida y guarda solicitudes; entrega un UUID de pedido |
| API de administración | `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id` | Autenticación, consulta, filtro y cambio de estado |
| Base de datos | Cloudflare D1 con SQLite | Tabla `orders` e índice por estado y fecha |
| Autenticación | Secreto `ADMIN_PASSWORD` y firma `ADMIN_SESSION_SECRET` | Protege el panel y las mutaciones administrativas |
| Hosting y despliegue | Cloudflare Pages + Wrangler | Sirve assets y ejecuta las funciones en producción |

### Datos guardados

La tabla `orders` almacena el identificador, nombre, celular, tipo de servicio, recojo, destino, dos enlaces de Maps, fecha solicitada, tamaño, peso aproximado, instrucciones, estado y marcas de creación/actualización. El celular tiene una restricción de nueve caracteres. Las operaciones usan consultas preparadas y la API valida los campos requeridos antes de insertar.

### Controles de seguridad

- Las funciones que cambian datos comprueban que el origen de la solicitud corresponda al sitio.
- La consulta y actualización del panel requiere una sesión firmada vigente.
- La cookie de sesión no es accesible desde JavaScript y se marca `Secure` cuando se usa HTTPS.
- Las respuestas JSON llevan `Cache-Control: no-store`.
- Los secretos se guardan en Cloudflare y `.dev.vars` permanece fuera del repositorio.
- El formulario comunica el guardado y el uso de datos para gestionar la cotización y preparar WhatsApp.

## Tecnologías

`Angular` · `TypeScript` · `HTML` · `CSS` · `Cloudflare Pages Functions` · `Cloudflare D1` · `SQLite` · `SQL` · `Wrangler` · `Git` · `GitHub`

## Ejecución local

Requiere Node.js y npm.

```bash
npm ci
npm start
```

Para probar también las Pages Functions y D1 local:

```bash
cp .dev.vars.example .dev.vars
npm run build
npm run dev:cloudflare
```

Edita `.dev.vars` con valores locales propios. No reutilices secretos de producción ni subas ese archivo a GitHub.

## Despliegue

1. Inicia sesión en Cloudflare con Wrangler.
2. Configura el binding D1 y aplica la migración con `npm run db:migrate:remote`.
3. En el proyecto Pages configura `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` como secretos.
4. Ejecuta `npm run build` y `npm run deploy`.

La página pública está disponible en [https://de-aqui-pa-alla.pages.dev/](https://de-aqui-pa-alla.pages.dev/). El panel es [https://de-aqui-pa-alla.pages.dev/admin](https://de-aqui-pa-alla.pages.dev/admin).

## Aporte de desarrollo

Implementé la interfaz y el flujo del formulario, la validación cliente-servidor, la API de pedidos, el esquema D1, el panel de seguimiento y la configuración de publicación en Cloudflare. El alcance une decisiones de experiencia de usuario con backend, persistencia y operación de una aplicación en producción.

