# Catálogo de mecánicas

Ideas del género; no es un inventario verificado de ningún juego. El objetivo es sumarlas todas, con diseño propio.

## Implementadas (v0.1)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Apilarse | siempre | quien lleva a otro encima no salta |
| Farol y portal | `L` y `G` | el portal abre cuando llega el farol, que ahí desaparece; se entra con la tecla. La misma tecla pasa el farol a quien esté a menos de 2 casillas, también a través de una pared de una |
| Botón | letra + `boton` | `canal`, `requiere`, `modo`: `mantener` o `fijo`. Con `requiere: "bloque"` solo lo aprieta una caja y muestra su dibujo; en los demás, la caja cuenta como uno |
| Compuerta | letra + `compuerta` | `canal`. Con un botón `mantener` vuelve al soltarlo; con uno `fijo` (dos topes a los costados) queda abierta. No se cierra encima de nadie |
| Bloque pesado | letra + `bloque` | `empuje`. Cuenta toda la fila en contacto que empuja, aunque haya alguien quieto en el medio; las fuerzas opuestas se restan |
| Ascensor por carga | letra + `ascensor` | `carga`, `sube` (casillas), `traba`: con traba queda arriba al llegar (muestra dos topes); sin traba baja cuando falta carga. Si hay algo debajo, sube un momento para dejarlo salir |
| Hongo resorte | `S` | — |
| Piso frágil | `~` | se cae a los 0,5 s; el contorno se llena hasta que vuelve |
| Espinas | `^` | hacen morir |

## Implementadas (tanda 2)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Botón con tiempo | letra + `boton` | `modo: "tiempo"` y `segundos`; la cuenta empieza al soltarlo |
| Puente | letra + `puente` | `canal`; existe mientras el botón está activo, no aparece encima de nadie |
| Plataforma móvil | letra + `plataforma` | `dx` o `dy` en casillas. Con `canal` va si está activo y vuelve si no; sin `canal` va y viene sola |
| Cañón | letra + `canon` | `dir`, `cada` (segundos), `canal` opcional que lo apaga. Los tiros mueren contra bloques y paredes |
| Cinta | `>` y `<` | es suelo; lleva jugadores y bloques a la mitad de la velocidad de caminar |
| Bicho | `%` | patrulla entre paredes y bordes; se elimina pisándolo o con un bloque, de costado hace perder |
| Semillas | `*` | son del equipo; el portal no abre hasta juntarlas todas |

Reglas de nivel, en `reglas`; se pueden combinar:

| Regla | Valor | Efecto |
|---|---|---|
| `cuerda` | casillas | une a cada jugador con el siguiente; sostiene al que cae, que trepa manteniendo saltar |
| `semaforo` | `verde` y `rojo` en segundos | en rojo, moverse o saltar hace perder; avisa 1 s antes |
| `oscuro` | casillas | cada uno ve solo a su alrededor y al farol |
| `gravedad` | multiplicador | menos de 1, saltos más largos |
| `niebla` | casillas por segundo | avanza desde la izquierda a partir de los 3 s y frena antes del portal |
| `tiempo` | segundos | límite para terminar |
| `reaparecer` | `true` | quien muere vuelve al segundo, en el último `!` que tocó esa persona, y conserva el farol. No se combina con `niebla` |
| `camara` | `"grupo"`, `"propia"` o `{"avance": casillas por segundo}` | `grupo` es la normal: todos ven lo mismo y se aleja para que entren todos. `propia` sigue a cada uno; a oscuras siempre es así. `avance` se mueve sola desde los 3 s: nadie pasa el borde derecho y quien queda atrás pierde; no se combina con `reaparecer` ni `oscuro` |
| `compartido` | `true` | un solo personaje; las teclas se reparten y con más de 4 jugadores se repiten |

Todo vuelve al inicio al reiniciar el nivel, también cuando alguien entra o se desconecta.

# Pendientes

- Rampas, bucles e impulsores de velocidad.
- Pelotas y otros objetos que ruedan o rebotan.
- Coleccionables individuales.
- Habilidad distinta por jugador: volar llevando a otro, romper, atraer, disparar.
- Cambio de tamaño.
- Gravedad que cambia dentro de un nivel.
- Modos: infinito por puntaje y competitivo.
