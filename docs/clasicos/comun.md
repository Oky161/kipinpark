# "Clásicos": lo común

La referencia son videos de dos jugadores, uno de cuatro y uno de seis; la comparación está en `docs/escalado.md`. Con 2 y con 6 se sigue lo que se vio. El de cuatro llegó después de los mundos 1 a 5: dónde no coincide está anotado ahí. Con 3, 5, 7 y 8 la cuenta es nuestra. Los nombres, las pistas y el arte son propios.

Cada mundo tiene su archivo, `mundo-N.md`: cómo se resuelve cada nivel, qué cambia según cuántos juegan y qué se supuso. Cómo se hace uno: `como-hacer-un-mundo.md`.

## En todos los mundos
- Quien cae al vacío no hace perder a nadie: vuelve a caer del cielo en el último suelo firme que pisó. Va en 1-1, 1-3, 2-1 y 2-3, los que tienen vacío. Los pinchos de 2-2 y 2-4 siguen reiniciando, porque el piso ya no vuelve. Si llevaba la lámpara, vuelve sin ella: queda en su lugar y hay que ir a buscarla (decisión del usuario).
- Regla `pesa`: con una caja o una persona en la cabeza no se salta, como en la referencia. Arriba de otro que camina se va a una vez y media, por cuenta nuestra.
- Los bots se acomodan a la persona: qué hacen en cada nivel está en su mundo.

## Con uno menos
En los mundos 1 y 2: dejando a uno quieto en el inicio los bots no ganan ninguno de los ocho (`tools/sin-uno.js`), y uno solo tampoco (`tools/solo.js`). No demuestra que no se pueda.
