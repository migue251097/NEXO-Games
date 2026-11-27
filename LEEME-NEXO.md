# NEXO Games 0.2 — fork de Hydra 4.4.1

Este ZIP contiene el proyecto original aportado por el usuario (commit 0efc3fadb822c181322794fcd0815a67e395a049), con modificaciones localizadas. Se conserva LICENSE MIT, interfaz React, biblioteca, integraciones, descargas y componentes originales. No se afirma que todas las integraciones remotas funcionen en el fork.

## Novedades
- Configuración > Fuentes de descarga > Catálogo web · NEXO. Importa metadatos de publicaciones de una URL HTTPS (HTML semántico, RSS/Atom o JSON Feed/WordPress). Para WordPress se puede indicar directamente su endpoint público de publicaciones.
- Guarda hasta 20 fuentes en almacenamiento local, permite actualización manual, borrado, búsqueda y filtro de menciones de español. Limita a 150 resultados por fuente. El idioma es una pista textual, no una comprobación del doblaje. No se descargan binarios, no se ejecutan scripts de páginas ni se extraen enlaces de descarga. La aplicación abre las publicaciones en el navegador externo.
- Errores visibles de HTTP, DNS, formatos y respuestas vacías; solicitudes HTTPS limitadas, resolución IPv4 pública fijada y sin acceso a redes privadas. No evade restricciones anti-bot. No hay paginación, adaptación de webs JavaScript, ni compatibilidad específica probada con PiviGames o BlizzBoyGames. No garantiza seguridad de los sitios externos.
- Identidad de empaquetado diferenciada, actualizador oficial deshabilitado, y se evita registrar el protocolo oficial. Como consecuencia, funciones que dependen de enlaces profundos de Hydra (algunos accesos directos y autenticación externa) pueden no funcionar en este fork. Los recursos visuales originales permanecen intactos, con atribución en LICENSE.

## Preparar Windows x64
1. Instalar Node.js LTS, Git, Rust (rustup), Visual Studio Build Tools con C++ Desktop y Windows SDK. Instalar Yarn clásico con `npm install -g yarn@1.22.22`.
2. Copiar `.env.nexo.example` a `.env`. Configurar endpoints de servicios de Hydra autorizados para tu entorno según la documentación de desarrollo. El repositorio original trae `.env.example` vacío y sus builds usan variables de CI privadas. No se incluyen claves ni endpoints inventados. Este es un requisito para que el catálogo original y servicios de red funcionen; no se garantiza acceso con una compilación no oficial. No introducir credenciales en el frontend.
3. Ejecutar `INICIAR-NEXO.bat` (instala dependencias y compila módulos nativos si faltan). Alternativa: `yarn install --frozen-lockfile`, `yarn dev`.
4. Ejecutar `COMPILAR-NEXO.bat` para comprobar tipos y construir Windows; la salida esperada está en `dist`. Requiere conexión para dependencias y artefactos nativos. No se entrega EXE precompilado.

## Pruebas
`node scripts/test-nexo-web.cjs` después de instalar dependencias: comprueba normalización, filtros, validación de URL y rangos IP. La validación no equivale a una auditoría completa de seguridad. No se ejecutó el build completo ni se probó en Windows en el entorno de entrega. Consultar README.md original para los requisitos y documentación de upstream.
