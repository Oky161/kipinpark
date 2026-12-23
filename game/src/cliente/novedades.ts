// Lo que muestra Changelog en el inicio. Los nombres de mundos, niveles y modos van entre comillas. La más nueva va arriba y los números no se saltean: lo revisa tests/reglas/niveles.ts.

export type Tipo = 'nuevo' | 'cambio' | 'ui' | 'fix';
export const TIPOS: Record<Tipo, string> = { nuevo: 'Nuevo', cambio: 'Cambio', ui: 'UI', fix: 'Fix' };
export interface Version { v: string; cambios: [Tipo, string][] }

export const NOVEDADES: Version[] = [
  { v: '1.11.4', cambios: [
    ['nuevo', 'Los pisos finos ahora se bajan, con la S. Un piso por toque, y la tecla se cambia en Configuración.'],
    ['nuevo', 'Contador de muertes de cada uno, en la sala y en la pausa.'],
    ['nuevo', 'En la sala de otro ves tu medalla y tu mejor tiempo del nivel que elige el host.'],
    ['cambio', 'Donde la cámara avanza sola, acelera si están todos cerca del borde de adelante y afloja si alguien se atrasa. Los tiempos de medalla de esos niveles se ajustaron.'],
    ['cambio', '"Trasbordo en marcha" va un poco más rápido.'],
    ['cambio', 'En "Relevo de aire" una barra muestra cuánto aire queda, y en el segundo tramo el primer botón prende el ventilador de atrás y el segundo, el de adelante.'],
    ['cambio', 'En "Ida y vuelta" la escalera del principio se cierra al abrir la pared: hay que volver por otro lado.'],
    ['ui', 'Si el nivel se reinicia caen todos: primero quien murió y enseguida el resto.'],
    ['ui', 'Los enemigos derrotados pegan un salto y caen al vacío.'],
    ['ui', 'Quien vuelve después de caerse entra desde el borde de arriba.'],
    ['ui', 'El cañón apagado se ve apagado: gris, con el caño caído.'],
  ] },
  { v: '1.11.3', cambios: [
    ['nuevo', 'Los bots saben jugar 13 niveles más, 19 en total: "Caja pesada", "Botón de caja", "Semáforo", "A oscuras", "El tragón", "Poca gravedad", "Cruce largo", "Cámara en movimiento", "Cajas de colores", "Chicos y grandes", "Por turnos", "Liviano y pesado" y "Por el techo".'],
    ['nuevo', 'Los bots empujan la caja que empujás, van al botón que dejás libre y frenan con la luz roja.'],
    ['cambio', 'Los bots arrancan apenas empieza el nivel y te esperan antes del primer obstáculo.'],
    ['cambio', 'En "Escalón" y en "Unos arriba, otros abajo", los bots miran qué parte hacés y toman la otra. Si cambiás, cambian.'],
    ['fix', 'Los bots ya no se quedan yendo de izquierda a derecha sin parar.'],
    ['fix', 'Con muchos bots, en "Escalón" dejan lugar para tomar carrera y cruzan el pozo de a uno.'],
    ['fix', 'En "Botón de caja" ya no se puede saltar el segundo punto de control: quien caía al pozo después quedaba abajo, sin forma de subir.'],
    ['ui', 'En el inicio y en la sala los tukis parpadean bastante más de vez en cuando.'],
    ['fix', 'Ganar un nivel con bots ya no abre niveles sin bots si te falta ganar los de antes.'],
  ] },
  { v: '1.11.2', cambios: [
    ['ui', 'La bandera del punto de control se pinta del color que elegiste. Cada uno ve la suya.'],
    ['ui', 'Los tukis parpadean cuando están quietos, en el juego, en la sala y en el inicio.'],
  ] },
  { v: '1.11.1', cambios: [
    ['cambio', 'Agarrar a un compañero ya no es instantáneo: sale un brote que se estira, trae al primero que toca y puede errar.'],
    ['cambio', 'De quien te lleva te soltás con Interactuar, ya no saltando. El lanzado hace una curva chica.'],
    ['cambio', 'Los jefes cambian de fase sin mandar a todos al inicio: cada uno sigue donde estaba.'],
    ['cambio', 'La última fase de "El Rodador" es otra: sin rayos, más rápida, de los dos lados y con enemigos.'],
    ['cambio', 'Los pisos que mueven también llevan a los enemigos.'],
    ['ui', 'La vida de los jefes es una barra arriba, con un tramo por fase. Al vencerlos se ve cómo se abre la salida.'],
    ['ui', 'Las teclas repartidas van en una sola fila, con el color y la cara de quien maneja cada una.'],
    ['ui', 'El personaje que manejan entre todos es blanco, igual para todos.'],
    ['ui', 'Al lado del título se lee qué hace la tecla Acción, en los niveles que la usan.'],
    ['ui', 'Los números que dicen cuántos jugadores faltan llevan un tuki al lado.'],
    ['fix', 'El carro ya no vibra al andar.'],
  ] },
  { v: '1.11.0', cambios: [
    ['nuevo', 'Bots: el host los agrega y los saca desde la sala, hasta completar ocho. Con uno ya se puede jugar solo.'],
    ['nuevo', 'Son tukis robot, con un color que no use nadie. Acompañan y ayudan, pero no resuelven el nivel por ustedes.'],
    ['nuevo', 'Por ahora saben jugar seis niveles: "Escalón", "El Rodador", "Mano larga", "Un personaje para todos", "Todos al carro" y "Unos arriba, otros abajo". Los demás avisan que todavía no.'],
    ['nuevo', 'Ganar con bots da la medalla "Práctica" y abre niveles, pero no suma logros ni tiempos.'],
    ['nuevo', 'El host puede expulsar a alguien de la sala: al pasar por encima aparece una cruz.'],
  ] },
  { v: '1.10.0', cambios: [
    ['nuevo', 'Mundo 12: "Mezclas". Nueve niveles que cruzan mecánicas de los otros mundos.'],
    ['nuevo', 'Mundo 13: "El último tramo". Ocho niveles y el jefe final de la campaña, que ahora tiene 117.'],
    ['nuevo', 'Jefe nuevo en "Patas para arriba": "Doble Cara". Cáiganle por arriba y por abajo a la vez.'],
    ['nuevo', 'Jefe final: "El Tragón". Las vidas son de todo el equipo y se ven arriba como corazones.'],
    ['nuevo', '40 logros con barra de progreso, desde el inicio y desde la sala. Lo que ya ganaste cuenta.'],
    ['nuevo', 'Medallas de bronce, plata y oro por tiempo en cada nivel de campaña, según cuántos jueguen.'],
    ['ui', 'El tiempo del intento se ve arriba. Al ganar, también cuánto faltó para la medalla que sigue.'],
    ['ui', 'El selector muestra tu mejor medalla de cada nivel.'],
    ['cambio', 'La pausa al ganar es un poco más larga, para llegar a leer la medalla.'],
  ] },
  { v: '1.9.1', cambios: [
    ['cambio', 'Si entrás sin apodo, sos "Tuki" con un número al azar, como "Tuki47".'],
    ['ui', 'El selector de niveles muestra un círculo por mundo, con el tuyo marcado.'],
  ] },
  { v: '1.9.0', cambios: [
    ['nuevo', '35 niveles nuevos, repartidos en los once mundos: ahora son 98.'],
    ['nuevo', 'Son más largos y mezclan mecánicas: cuerda con semáforo, vuelo a oscuras, gravedad con casco, turnos con relojes.'],
    ['nuevo', '"Poderes" y "Pelotas y piezas" son los que más crecen, con cinco y cuatro niveles.'],
    ['nuevo', '"Sin ayuda" suma tres pruebas: "Vuelo rasante", "Sin frenar" y "Elegir antes del rojo".'],
  ] },
  { v: '1.8.0', cambios: [
    ['nuevo', 'Primer jefe: "El Rodador", al final de "Peligros". Frenalo con la caja entre varios y saltale a la panza.'],
    ['nuevo', 'Otro jefe: "El Muro", al final de "Pelotas y piezas". Pasen la pelota entre dos y péguenle en el ojo.'],
    ['nuevo', 'Tecla Acción, en la E: atrae y lanza compañeros y da vuelta la gravedad. Se cambia en Configuración.'],
    ['cambio', 'Interactuar (W) queda para el portal, soltar habilidades y bajar del vehículo.'],
    ['cambio', '"Mano larga", "Todos de cabeza" y "Al derecho y al revés" ahora se juegan con Acción.'],
    ['cambio', 'El primer nivel de cada mundo está siempre abierto.'],
    ['ui', 'El selector muestra hasta nueve niveles por mundo.'],
  ] },
  { v: '1.7.2', cambios: [
    ['fix', 'Menos tirones con mala conexión: si se pierde un paquete, el resto ya no espera.'],
  ] },
  { v: '1.7.1', cambios: [
    ['ui', 'Changelog en el inicio, con todos los cambios versión por versión.'],
  ] },
  { v: '1.7.0', cambios: [
    ['nuevo', 'Mundo "Sin ayuda": seis niveles donde cada uno pasa por su cuenta y, si uno falla, pierden todos.'],
    ['ui', 'El parlante de Configuración silencia sin mover la barra de volumen.'],
    ['fix', 'Plataformas, cintas, bichos y cajas ya no avanzan a tirones.'],
    ['fix', 'Menos delay entre la simulación y lo que se ve.'],
    ['fix', 'Los toques cortos de tecla ya no se pierden.'],
  ] },
  { v: '1.6.6', cambios: [
    ['cambio', 'El salto depende de cuánto se aprieta: un toque es un saltito.'],
    ['cambio', 'Menos consumo de red: el host manda solo lo que cambió.'],
    ['cambio', 'No se puede entrar a una sala con un nombre repetido.'],
    ['ui', 'La pausa dice quién la pidió y deja abrir la configuración.'],
    ['ui', 'Los invitados ven en la sala el nivel que marca el host.'],
    ['fix', 'Apretar un botón de la barra del nivel ya no mueve a los demás.'],
  ] },
  { v: '1.6.5', cambios: [
    ['nuevo', 'Mundo "Patas para arriba": seis niveles con rampas, hielo y gravedad invertida.'],
    ['nuevo', 'Imán: da vuelta la gravedad del que lo lleva.'],
  ] },
  { v: '1.6.4', cambios: [
    ['ui', 'En el menú, lo más común es que salten pocos tukis a la vez.'],
  ] },
  { v: '1.6.3', cambios: [
    ['ui', 'Los tukis del menú saltan al azar.'],
  ] },
  { v: '1.6.2', cambios: [
    ['nuevo', 'Mundo "Cada uno lo suyo": seis niveles con habilidades por jugador.'],
    ['nuevo', 'Botas, guantes, casco y alas: se agarran del mapa y se pueden soltar.'],
    ['nuevo', 'Vehículo para todo el equipo: cada uno maneja una parte.'],
    ['fix', 'La cámara ya no se queda atrás en computadoras lentas.'],
  ] },
  { v: '1.6.1', cambios: [
    ['ui', 'Botones para copiar el código o el link de la sala, y para pegarlo al unirse.'],
    ['ui', 'Unirse acepta el código en minúscula, con espacios o el link entero.'],
    ['fix', 'Volver al menú borra el código anterior.'],
  ] },
  { v: '1.6.0', cambios: [
    ['nuevo', 'Mundo "A saltos": cinco niveles con semillas propias, relojes, gravedad e impulsores.'],
    ['ui', 'Las zonas de gravedad apagadas se ven con borde punteado.'],
  ] },
  { v: '1.5.0', cambios: [
    ['nuevo', 'Semillas propias: cada una la junta solo el jugador de su color.'],
    ['nuevo', 'Reloj por jugador: si uno llega a cero, pierden todos.'],
    ['nuevo', 'Zonas de gravedad liviana y pesada, e impulsores que lanzan en arco.'],
    ['ui', 'Configuración en el inicio, con volumen y teclas.'],
  ] },
  { v: '1.4.0', cambios: [
    ['nuevo', 'Nivel "Desde abajo", con pisos que se atraviesan al saltar.'],
    ['nuevo', 'Rayos en zigzag, también acostados.'],
    ['nuevo', 'Sonidos para lo que todavía no tenía.'],
    ['ui', 'Botones del inicio un poco más chicos.'],
  ] },
  { v: '1.3.0', cambios: [
    ['nuevo', 'Modo sin fin "Encastrar" y nivel "A encastrar": cada jugador es una pieza que cae.'],
    ['nuevo', 'Modo sin fin "Volar atados": todos aleteando, unidos por la cuerda.'],
  ] },
  { v: '1.2.0', cambios: [
    ['nuevo', 'Mundo "Pelotas y piezas", con ladrillos que se rompen a pelotazos.'],
    ['nuevo', 'Niveles con varias pelotas a la vez.'],
    ['nuevo', 'Duelo "Territorio": la pelota pinta con el color del último que la tocó.'],
  ] },
  { v: '1.1.1', cambios: [
    ['ui', 'Menús un poco más chicos, con más aire alrededor.'],
    ['ui', 'Ícono propio en la pestaña del navegador.'],
  ] },
  { v: '1.1.0', cambios: [
    ['nuevo', 'Seis mundos, con niveles que se abren a medida que se ganan.'],
    ['cambio', 'Todos ven el mismo cuadro del nivel, sin ventaja por el monitor.'],
    ['ui', 'Menús, sala y sprites rehechos en estilo minimalista, con letra propia.'],
    ['ui', 'Los menús se agrandan según la ventana.'],
    ['ui', 'Una flechita marca quién sos y los nombres van en color.'],
  ] },
  { v: '1.0.3', cambios: [
    ['nuevo', '15 niveles más, dos modos sin fin y cuatro duelos.'],
    ['nuevo', 'Pausa para todos, sonidos y animación de muerte.'],
    ['cambio', 'La lámpara pasa de mano al chocar y se puede salir del portal.'],
    ['cambio', 'La cámara en movimiento empuja en vez de hacer perder.'],
    ['fix', 'La cuerda ya no deja caminar por las paredes.'],
  ] },
  { v: '1.0.2', cambios: [
    ['nuevo', 'Cada uno elige su color en la sala.'],
    ['nuevo', 'Cámara compartida que se aleja para mostrar a todos.'],
    ['nuevo', 'Nivel "Cámara en movimiento": hay que seguirle el ritmo.'],
    ['cambio', 'Personajes más pesados y saltos más cortos.'],
    ['fix', 'Si el host y un invitado tienen versiones distintas, avisa en vez de congelarse.'],
  ] },
  { v: '1.0.1', cambios: [
    ['nuevo', '13 niveles más.'],
    ['nuevo', 'Puentes, plataformas, cañones, cintas, bichos y semillas.'],
    ['nuevo', 'Cuerda, semáforo, oscuridad, niebla, tiempo límite y reaparición.'],
    ['fix', 'Los empujes para lados opuestos ahora se restan.'],
  ] },
  { v: '1.0.0', cambios: [
    ['nuevo', 'Primera versión: cinco niveles cooperativos, de 2 a 8 jugadores.'],
    ['nuevo', 'Salas con código, directo entre navegadores y sin cuentas.'],
  ] },
];
