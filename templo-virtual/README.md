# Templo de instrucción

Recorrido tridimensional por el simbolismo de los tres primeros grados del Rito Escocés Antiguo y Aceptado, pensado para hermanos mayores. Es independiente de Lectura Rápida.

Se abre `index.html` en el navegador; no requiere instalación ni internet.

- `contenido.js`: textos, cámaras, rótulos, preguntas y fuentes. Siguen la liturgia de la Gran Logia Unida Mexicana, Gran Oriente de Veracruz; aquí se adaptan a otra.
- `templo.js`: modelo 3D y animaciones.
- `app.js` e `index.html`: interfaz.
- `voz/`: narración grabada con voz sintética grave. Si cambia un texto de `contenido.js`, ejecute `voz/generar.py` (ahí se explica cómo); mientras tanto, ese texto lo lee la voz del dispositivo.
- `vendor/` y `fuentes/`: Three.js r160 (MIT) y tipografías (OFL), con sus licencias.

Cada grado termina con una evaluación de diez preguntas. Para entrar al siguiente hacen falta diez aciertos y las palabras sagrada y de pase de ese grado.

No contiene palabras, signos, toques, marchas ni baterías. Las palabras que abren cada grado están en `app.js` solo como huellas (`LLAVES`, calculadas con `cifrar`). El candado cierra la página, no los archivos: quien abra el código puede leer los textos.
