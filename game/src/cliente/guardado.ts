// El juego se llamaba KipinPark: pasa lo guardado en el navegador al nombre nuevo, para que nadie pierda su progreso.
// Se importa antes que nada: los demás módulos leen lo suyo apenas cargan.
try {
  for (const vieja of Object.keys(localStorage)) {
    if (!vieja.startsWith('kipinpark.')) continue;
    const nueva = vieja.replace('kipinpark.', 'tukipark.');
    // También cambió de nombre un nivel, y los ganados se guardan por archivo.
    if (localStorage.getItem(nueva) === null) localStorage.setItem(nueva, localStorage.getItem(vieja)!.replace('15-un-solo-kipin', '15-un-solo-tuki'));
    localStorage.removeItem(vieja);
  }
} catch { /* sin almacenamiento se juega igual */ }
export {};
