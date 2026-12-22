# Prompt 14: Doble Cara y El Tragón

Leé `CLAUDE.md`, `docs/plan/README.md` (reglas comunes), `docs/plan/niveles-comun.md`, la sección 3 de `docs/mega-pack.md` y cómo quedó documentado el objeto `jefe` en `docs/mecanicas.md`. Rama propia: `plan/14-jefes-finales`. Corre a la vez que los prompts 12, 13 y 15: no tocar sus niveles ni el código de logros.

## Niveles
- `93-doble-cara`, último de "Patas para arriba".
- `117-el-tragon`, último de "El último tramo". Ese mundo lo crea el prompt 13 en otra rama: acá, crearlo en `levels/orden.json` con este único nivel; se unen después.

## Motor
Sobre la base que ya existe, como datos siempre que se pueda:
- Doble Cara: `flota`, y `pisar` por las dos caras con menos de 1 segundo de diferencia, con rebote también al revés.
- El Tragón: `aspira`, y `caja` y `grieta` como puntos débiles.
- Regla de muerte `vidas`, comunes: 4 más la mitad del equipo. Quien muere pierde una y vuelve del cielo; sin vidas, se empieza de cero. Las que quedan se ven con sprites, sin texto.

## A tener en cuenta
- El Tragón es el monstruo de la regla `niebla`, visto entero: que se reconozca.
- Es el cierre de la campaña. Al vencerlo, el cartel dice "Fin de la campaña", como hoy en el último nivel.
- En la fase 3, quien lleva el casco no puede quedar encerrado en la boca, tampoco si el resto muere.
- El Rodador y El Muro tienen que seguir igual.

## Pruebas
Las mismas que piden los dos primeros jefes: bots con 2, 3, 5 y 8, fases, ataques, vidas, que no se gane sin cooperar y `validar()`.

## Listo cuando
Pruebas y `npm run check` bien, los dos jefes jugados en el navegador hasta ganar y hasta perder, documentación al día y commit en la rama. Informe final como en `niveles-comun.md`, con capturas de cada fase.
