# family-feud

Proyecto familiar, no oficial y sin relación con la marca del juego.

Marcador para el anfitrión de un juego de encuestas entre dos equipos. Es una web estática: no necesita servidor ni compilación.

## Instalar en el iPad

1. Abre la dirección de la app en Safari.
2. Toca Compartir y luego "Agregar a pantalla de inicio".
3. Ábrela una vez con internet. Después funciona sin conexión.

La partida se guarda solo en ese dispositivo.

## Créditos

La lectura de tarjetas con foto usa Tesseract.js (licencia en `ocr/LICENCIA-tesseract.md`) y ocurre dentro del dispositivo.

## Edición Ecuador

En `ecuador/` hay otra versión con 620 preguntas incluidas (la mitad sin censura, para adultos) (75% cultura ecuatoriana, 25% general). No usa tarjetas ni cámara.
Las preguntas están en `ecuador/fuente/*.txt`; `arma.py` las revisa y genera `ecuador/preguntas.js`.
`formas*.txt` y `sinonimos.txt` tienen las otras formas de decir cada respuesta.
Los puntos son estimados: no salen de una encuesta real.
