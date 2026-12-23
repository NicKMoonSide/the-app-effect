# Despliegue

## Plataforma elegida: GitHub Pages

La app es 100 % estática (HTML, JS, CSS e imágenes), así que basta un hosting estático. Se comparó con las alternativas más usadas:

| Plataforma | Idoneidad para esta app | Licencia / coste | Popularidad | Historia | Seguridad y confianza |
|---|---|---|---|---|---|
| **GitHub Pages** ✅ | Muy alta: el código ya vive en GitHub; se publica solo con cada `git push` mediante Actions. Sin cuentas extra. | Gratis en repos **públicos** (en privados requiere GitHub Pro/Team). Límite blando de 100 GB/mes y sitio de 1 GB. | Estándar de facto para proyectos abiertos y documentación. | Lanzado por GitHub en 2008; desde 2022 admite despliegue con Actions. | HTTPS automático, propiedad de Microsoft/GitHub, sin funciones de servidor que asegurar. |
| Cloudflare Pages | Muy alta. Mejor opción si el repo tuviera que ser privado. | Gratis, ancho de banda estático ilimitado, 500 builds/mes, repos privados. | Muy popular; suele recomendarse como opción gratuita por defecto. | Lanzado en 2021 sobre la CDN de Cloudflare. | CDN global, protección DDoS incluida. Requiere crear cuenta de Cloudflare. |
| Netlify | Alta. Útil si después hacen falta formularios o funciones. | Plan gratis basado en créditos (300/mes); el sitio puede pausarse al agotarlos. | Muy popular entre principiantes (Netlify Drop). | Pionero del "Jamstack" desde 2014. | Buena reputación; HTTPS y previsualizaciones por rama. |
| Vercel | Alta técnicamente, pero orientado a Next.js. | Plan Hobby gratis **solo para uso no comercial**. | Muy popular en el ecosistema React/Next. | Creado en 2015 (antes ZEIT), autores de Next.js. | Buena reputación; condiciones de uso más restrictivas. |

**Decisión:** GitHub Pages, porque evita una cuenta y un servicio adicionales y el despliegue queda atado al repositorio. Si más adelante el repositorio debe ser privado sin pagar GitHub Pro, la alternativa es **Cloudflare Pages** (no requiere cambios en el código: comando `npm run build`, carpeta `dist`).

Fuentes: [GitHub Docs: custom workflows](https://docs.github.com/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [comparativa de planes gratuitos 2026 (dev.to)](https://dev.to/zawarkhan/netlify-vs-vercel-vs-cloudflare-pages-vs-github-pages-free-plans-compared-2026-15el), [hostlater: límites reales](https://hostlater.com/static-website-hosting/), [beehexa: hosts estáticos gratuitos](https://www.beehexa.com/blog/free-static-site-hosting/). Contenido resumido con palabras propias.

## Cómo se publica

```mermaid
flowchart LR
    Dev[Cambio en el código<br/>o nuevo diseño en /templates] --> P[git push a main]
    P --> A[GitHub Actions<br/>.github/workflows/deploy.yml]
    A --> I[npm ci]
    I --> B[npm run build<br/>vue-tsc + vite]
    B --> U[Subir dist/ como artefacto]
    U --> D[Deploy a GitHub Pages]
    D --> W([https://usuario.github.io/the-app-effect/])
```

- `vite.config.ts` usa `base: './'`, así la app funciona dentro de la subruta `/the-app-effect/`.
- El workflow también se puede lanzar a mano desde la pestaña **Actions → Deploy → Run workflow**.

## Desarrollo local

```powershell
npm.cmd install
npm.cmd run dev      # http://localhost:5173
npm.cmd run build    # genera dist/
npm.cmd run preview  # sirve dist/ en http://localhost:4173
```

> En Windows, PowerShell bloquea `npm.ps1`; usa `npm.cmd` o ejecuta desde `cmd`.

## Privacidad

Los archivos de participantes y los diseños subidos se procesan en el navegador. GitHub Pages solo sirve los archivos de la app; no recibe ni guarda nombres.
