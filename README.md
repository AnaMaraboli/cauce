# CAUCE

Una aplicación web de metas personales. Crea metas, registra avances, ajusta estrategias, simula escenarios y guarda reflexiones semanales.

## Empezar

No requiere dependencias ni compilación. Abre `index.html` en un navegador moderno o inicia un servidor local desde esta carpeta.

```sh
python -m http.server 8000
```

Visita `http://localhost:8000`. Para una primera exploración, usa **Explorar demo**. Los cambios de demostración se mantienen separados de tus datos personales.

## Publicar en GitHub y Netlify

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta, incluidos `netlify.toml` y `.gitignore`.
2. En Netlify, añade un sitio desde un repositorio existente y selecciona el repositorio de CAUCE.
3. Usa la raíz del repositorio como directorio de publicación (`.`). Deja vacío el comando de compilación. La configuración incluida establece el directorio.
4. Publica el sitio. Los cambios posteriores en la rama de producción pueden desplegarse automáticamente.

También puedes descomprimir el ZIP y arrastrar la carpeta que contiene `index.html` a la opción de despliegue manual de Netlify.

## Datos y privacidad

Las metas y los movimientos se guardan en `localStorage` del navegador. No hay servidor de datos, cuentas ni sincronización entre dispositivos. Cada dominio y navegador tiene su propio almacenamiento. Borrar los datos del sitio puede eliminar los registros. Usa **Ajustes → Descargar respaldo** para conservar una copia JSON y **Importar datos** para restaurarla. Los respaldos de CAUCE 3.0 son compatibles.

## Archivos

- `index.html` — estructura y vistas.
- `styles.css` — diseño adaptable y temas claro y oscuro.
- `app.js` — navegación, metas, simulación y respaldos.
- `favicon.svg` — icono.
- `netlify.toml` — publicación estática y cabeceras.

## Comprobación

Con Node.js 18 o posterior, ejecuta `node --test tests/*.test.cjs` desde la carpeta del proyecto. Las pruebas cubren cálculos, validación de respaldos y utilidades. Para probar la interfaz, crea una meta, registra un avance, usa el simulador y exporta e importa una copia de demostración.
