# Notas de rental

Herramienta para llenar la Rental Delivery Note de Alsina: se pega el cuadro de Axapta, suma las cantidades por artículo e imprime 3 copias.

**Página:** https://sinsapiar1.github.io/notas-de-rental/

## Correlativo

El último número usado se guarda en línea (Netlify Blobs) y todas las computadoras ven el mismo. La página propone el siguiente, reserva el número al imprimir y avisa si otra computadora ya lo usó. "Descargar correlativo" baja la lista completa.

El servicio está en `netlify/functions/correlativo.mjs`. Solo guarda número, fecha y hora.

Los cuadros de Axapta y los datos de clientes no se suben: se procesan en el navegador.
