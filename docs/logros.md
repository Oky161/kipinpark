# Logros y medallas

Todo se guarda en cada navegador y cada uno cuenta lo suyo. Host e invitados miran las mismas fotos de la partida (`cuenta.ts`), así que no viaja nada nuevo por la red.

| Archivo de `game/src/cliente/logros/` | Qué tiene |
|---|---|
| `lista.ts` | Los 40 logros, como datos |
| `cuenta.ts` | De las fotos de un nivel a lo que pasó en él |
| `datos.ts` | Lo guardado: cómo es, cómo se lee aunque esté roto y cómo se suma |
| `evaluar.ts` | Cuánto va de cada logro y cuáles son nuevos |
| `medallas.ts` | Límites de cada medalla y formato del tiempo |
| `guardado.ts` | Lo único que toca el navegador |

Las pantallas son `pantallas/logros.ts` (la lista) y `pantallas/premio.ts` (reloj, medalla al ganar y aviso).

## Agregar un logro

1. Sumar una entrada en `lista.ts` con `id`, `titulo`, `texto`, `meta` y `fuente`. En el texto, `#` es la meta. Sin `meta`, son todos los niveles que haya: si se agregan niveles, sube sola.
2. Si alguna fuente que ya existe alcanza, no hace falta más código.
3. Agregar sus casos en `tests/reglas/logros.ts`: que avance, que se complete, que no cuente dos veces y que no salga sin merecerlo. También hay que subir ahí el total de logros.

| `fuente.de` | Qué cuenta |
|---|---|
| `ganados` | Niveles ganados de un `mundo` (por su nombre) o de toda la campaña |
| `nivel` | Si se ganó el nivel `id` |
| `record` | El récord del modo sin fin `id` |
| `limpios` | Niveles ganados sin fallar; acepta `mundo` o `jefe: true` |
| `medallas` | Medallas `desde` 1 (bronce), 2 (plata) o 3 (oro) |
| `cuenta` | Un número que se suma: `llevar`, `techo`, `torre`, `semillas`, `duelos` |
| `distintos` | Cuántas cosas distintas hay en una lista: `juntos`, `cantidades`, `jugados`, `rivales` |

Para contar algo nuevo:

1. Agregar el nombre a `CONTADORES` o a `LISTAS` en `datos.ts`. En lo guardado antes, empieza vacío.
2. Detectarlo en `cuenta.ts` y sumarlo al `Suceso`.
3. Pasarlo a lo guardado en `sumar()`, en `datos.ts`.

El `id` de un logro no se cambia nunca: es lo que queda guardado. Un logro conseguido no se pierde aunque después cambie la meta.

## Reglas de la cuenta

- **Fallar**: perder el intento, que caiga cualquiera del equipo o gastar una vida contra un jefe, desde que se llegó al nivel. El botón Reiniciar no es una falla, pero reintentar tampoco borra las que hubo; cambiar de nivel, volver a la sala o que cambie la gente, sí. Una caída en el descanso entre dos fases de un jefe también cuenta.
- **Lo caminado** (llevar a alguien, ir por el techo) y la torre suman también en intentos perdidos. Se guardan al terminar el nivel, al volver a la sala y al cerrar.
- **Todos al portal**: menos de 2 segundos entre el primero y el último.
- **Con un solo tuki para todos** no valen la torre ni entrar juntos. Lo caminado por el techo es de cada uno.
- **Duelos**: cuentan los terminados. Si empatan todos, nadie ganó.
- **Lo ya hecho**: niveles ganados y récords de antes cuentan. Lo demás empieza de cero.
- El aviso sale al terminar el nivel, nunca durante.

## Lo guardado

Está en `tukipark.logros`, aparte de los niveles ganados y los récords, que no cambiaron. `formato` se sube si cambia la forma. Lo que falta o está roto se lee como vacío, sin perder el resto. Dos pestañas del mismo navegador comparten lo guardado.

## Medallas

Llevan reloj y medalla los niveles de campaña; sin fin y duelos, no. El tiempo es el del intento: reiniciar lo vuelve a cero y la pausa no cuenta. En un jefe que vuelve a su fase, se suman los intentos desde el comienzo del nivel.

Los límites salen de lo que tardan los bots con 2, 3, 5 y 8 jugadores, en `levels/tiempos.json`. Con 4, 6 y 7 se toma lo que corresponde entre los dos valores medidos. Vale el más generoso de los dos:

| | Veces el bot | En un jefe | Al menos, sobre el bot |
|---|---|---|---|
| Oro | 1,3 | 1,45 | 3 s |
| Plata | 1,75 | 2 | 8 s |
| Bronce | 2,5 | 2,9 | 18 s |

Se redondea para arriba, a segundos enteros. Más lento que el bronce, no hay medalla. Se guardan la mejor medalla y el mejor tiempo: la medalla no se pierde si después cambia el límite.

### Casos especiales

Cada nivel tiene en `tiempos.json` su `bot` y, si hace falta:

- `minimo`: segundos que nadie puede apurar (cámara que avanza sola, a su velocidad más alta, niebla, semáforo, turnos). Las veces se aplican solo a lo que pasa de ahí.
- `tope`: el límite de tiempo del nivel, con lo que suman sus relojes. El bronce no lo pasa y la plata se corre al medio entre el oro y el tope, para que siga habiendo diferencia.
- `unico`: en "Sin ayuda", los mismos límites con cualquier cantidad.
- `jefe`: usa las veces de los jefes.
- `mano`: segundos puestos a mano, que reemplazan a los del bot. El script no los toca.

En los niveles de encastrar, el tiempo del bot es la mediana de las partidas que gana, entre 21.

Llevan `mano` los niveles donde el tiempo del bot es cuestión de suerte: los jefes "El Muro", "Doble Cara" y "El Tragón", "Patear bajo tiros", "Cargar al dormido" y "Pase entre dormidos". En "El Muro", por ejemplo, tarda 169 segundos con 2 y 43 con 5. En los demás niveles el bot tiene que sacar oro, y en estos, alguna medalla: lo revisa una prueba.

## Medir los tiempos

Desde la raíz:

```
node tools/tiempos.js              todos los niveles, unos diez segundos
node tools/tiempos.js 44-botas     solo los que tengan ese texto
node tools/tiempos.js --ver        muestra sin escribir
```

Avisa los que cambiaron más de un 10 %. Hay que correrlo al agregar un nivel de campaña o al cambiar uno o su plan de bots. Si a un nivel le falta el tiempo, se juega igual, con reloj y sin medalla, pero `npm test` falla para que no se publique así.

Conviene mirar los números raros: si con más o con menos gente el tiempo salta sin motivo, es suerte del bot y va `mano`.
