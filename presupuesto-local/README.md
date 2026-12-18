# Presupuesto Local

Versión web preliminar, móvil-first y autocontenida de la app de presupuesto personal solicitada.

## Incluye

- Registro de ingresos y gastos por categoría.
- Presupuesto mensual por categoría con porcentaje usado y saldo restante.
- Panel con balance, gasto por categoría y lectura rápida en lenguaje sencillo.
- Gráfico de tendencia de ingresos y gastos de los últimos seis meses.
- Recomendaciones inteligentes calculadas localmente (sin enviar movimientos a ningún servidor).
- Importación y exportación CSV. La importación tolera columnas en español/inglés y archivos exportados de Ripio con monto, fecha, tipo y categoría.
- Preparación para Ripio: no guarda claves ni simula una conexión API. Mientras no haya un conector oficial autorizado, el flujo seguro es importar el CSV de Ripio.
- Persistencia en `localStorage`, instalación como PWA y experiencia responsive de una mano.

## Ejecutar

Desde esta carpeta:

```bash
python3 -m http.server 4173
```

Luego abrir `http://127.0.0.1:4173`.

También se puede servir con cualquier servidor estático. No necesita `npm install` ni una API.

## Formato CSV soportado

La exportación de la app genera:

```csv
fecha,tipo,categoria,monto,nota,origen
2026-10-03,gasto,Comer fuera,46500,"Cena con amigos",Local
```

La importación reconoce alias como `date`, `fecha`, `amount`, `monto`, `importe`, `type`, `tipo`, `category`, `categoría`, `description` y `nota`. Acepta separador coma, punto y coma o tabulador.

## Seguridad y migración a Cloud

Esta preliminar no usa credenciales, cookies de sesión ni llamadas externas. Para la futura versión móvil gestionada, Ripio debería integrarse mediante un backend autorizado: las credenciales nunca deben entrar en React Native ni en `localStorage`. La IA gestionada se puede conectar después a través del backend de Manus, conservando el motor local como fallback offline.
