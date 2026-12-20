# Amigo Invisible — guía de desarrollo
Exportación del código fuente de la versión publicada. No incluye participantes,
base de datos activa, credenciales, claves de cifrado ni identidad del sitio publicado.

## Desarrollo en Visual Studio Code
1. Descomprime el ZIP y abre la carpeta AmigoInvisible.
2. Instala Node.js 22.13 o superior, npm y Git.
3. En el terminal integrado, ejecuta:

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_wide_rage.sql
npm run dev
```

Aplica la migración una sola vez por base de datos. Abre la URL de localhost que
muestre el terminal. El entorno de desarrollo incluye una simulación local de inicio
de sesión, solo para pruebas en tu ordenador. Usa exclusivamente datos ficticios.
El envío real está bloqueado mientras no se configuren las variables del servidor.

## Subir el código a GitHub
Crea un repositorio vacío, preferiblemente privado, y ejecuta:

```sh
git init
git add .
git commit -m "Primera versión de Amigo Invisible"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/amigo-invisible.git
git push -u origin main
```

Sustituye TU_USUARIO por tu cuenta. No incluyas archivos .env, .dev.vars, bases
de datos, credenciales ni datos de menores. Los archivos sensibles locales se
excluyen mediante .gitignore.

## Alojamiento fuera de ChatGPT Sites
GitHub sirve para versionar el código; GitHub Pages por sí solo no ejecuta el
backend, la base de datos ni el envío de correos de esta aplicación.

IMPORTANTE: esta versión confía en la identidad autenticada que inyecta la
infraestructura de ChatGPT Sites en las cabeceras de las peticiones. NO despliegues
esta copia tal cual como servicio público independiente: un servidor externo debe
validar una sesión real en el backend, impedir la suplantación de cabeceras y
proteger la inicialización de administrador. El inicio de sesión local simulado
nunca debe usarse en producción.

Para un despliegue independiente habrá que configurar Cloudflare Workers y D1,
adaptar la autenticación (por ejemplo, un proveedor de identidad y sesiones
verificadas en servidor), guardar RESEND_API_KEY, EMAIL_FROM y DRAW_SECRET como
secretos del entorno y probar los permisos, el envío y el tratamiento de datos.
No se ha verificado un despliegue externo ni la instalación en Windows.

## Archivos principales
- app/page.tsx — interfaz de familias y organizador.
- app/globals.css — estilos responsivos.
- app/api/event/route.ts — API, inscripción, sorteo, cifrado y correo.
- db/schema.ts y drizzle/ — base de datos y migración.
- package.json y package-lock.json — dependencias.
