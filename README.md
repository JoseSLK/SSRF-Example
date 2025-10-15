# Demo SSRF Didáctico

Este proyecto muestra un ejemplo mínimo de SSRF (Server-Side Request Forgery).

Incluye:

- Un servidor Express con un endpoint vulnerable `/fetch`.
- Un endpoint mitigado `/fetch-safe` con validaciones.
- Un servicio interno en `127.0.0.1:9000` que expone un secreto.
- Una UI simple para probar.

## Requisitos

- Node.js >= 18

## Instalación

```bash
npm install
```

## Ejecutar

En una terminal, iniciar el servicio interno (expone `GET /secret`):

```bash
npm run internal
```

En otra terminal, iniciar el servidor de la demo:

```bash
npm run dev
```

Abrir `http://localhost:3000` en el navegador.

## Cómo reproducir el SSRF

1. Con el servicio interno corriendo, abre la UI.
2. Cambia el campo "URL objetivo" a `http://127.0.0.1:9000/secret`.
3. Presiona "Llamar /fetch (vulnerable)".
4. Verás que el servidor de la demo (no el navegador) hace una solicitud HTTP hacia `127.0.0.1:9000/secret` y devuelve el contenido, revelando el secreto.

Esto es SSRF porque el atacante controla una URL que el servidor solicitará desde su propia red/host, accediendo a recursos que el atacante no podría alcanzar directamente desde internet (por ejemplo, servicios internos).

## Mitigación demostrada

Usa "Llamar /fetch-safe (seguro)" para la misma URL. El endpoint hará:

- Validación de esquema (solo `http`/`https`).
- Allowlist de hosts/puertos (`example.com`, `httpbin.org`).
- Resolución DNS y bloqueo de IPs privadas/loopback.

Como resultado, la solicitud a `127.0.0.1` será bloqueada con `403`.

## Notas de seguridad

- La validación debe combinar allowlists, bloqueo de rangos privados/loopback, y manejo cuidadoso de redirecciones y DNS rebinding.
- En producción, se recomienda realizar llamadas salientes desde un egress proxy con políticas y listas de control robustas.
