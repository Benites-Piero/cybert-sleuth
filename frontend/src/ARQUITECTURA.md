# Cyber Sleuth

- Nombre oficial: **Cyber Sleuth** (nunca "Detective Cibernético" ni "Ciberdelincuente").
- Stack: React 19 + TypeScript + Vite + Supabase. Todo debe ser gratis, sin servicios de pago.
- Idioma: español (`lang="es"`). Diseño mobile-first.

## Diseño (estilo B)
- Tipografías: Fredoka (títulos), Nunito (texto). Prohibido usar Inter, Poppins, Plus Jakarta Sans y Barlow Condensed.
- Colores (variables CSS en `src/styles/tokens.css`):
  fondo #FFF7E8, tinta #1B1F3B, primario #FF6B35, seguro #2EC4B6,
  peligro #E63946, acento #FFC53D.
- Botones con relieve (borde inferior de 4px), esquinas de 16px.
- Prohibido: etiquetas pequeñas en mayúsculas encima de cada título, banners con degradado,
  tarjetas idénticas repetidas, mayúsculas en títulos.
- Una acción principal por pantalla. La Home es la ruta de aprendizaje.
- Mascota: zorro detective (SVG propio) con expresiones: feliz, pensando, triste, celebrando.

## Código
- Carpetas: src/pages, src/components, src/data, src/hooks, src/lib, src/styles.
- Contenido (retos, módulos, escenarios) en src/data, nunca dentro de componentes.
- Componentes de menos de 200 líneas. Sin `any`. Cada cambio debe pasar `npm run build`.
- No tocar src/lib/supabase.ts sin pedirlo.