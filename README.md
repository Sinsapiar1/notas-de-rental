# Notas de rental

Herramienta para llenar la Rental Delivery Note de Alsina: se pega el cuadro de Axapta, suma las cantidades por artículo y saca el PDF con 3 copias.

**Página:** https://sinsapiar1.github.io/notas-de-rental/

## Correlativo

[`correlativo.csv`](correlativo.csv) dice en qué número vamos. La primera línea es el último usado.

Para que la página lo actualice sola, en cada computadora se conecta una vez:

1. Crear una clave en https://github.com/settings/personal-access-tokens/new
2. Repository access: **Only select repositories** → `notas-de-rental`
3. Permissions: **Contents** → **Read and write**
4. Pegarla en la página, en "Conectar el correlativo"

La clave queda guardada solo en ese navegador. No la subas a este repositorio, que es público.

Los cuadros de Axapta y los datos de clientes no se suben: se procesan en el navegador. Al correlativo solo van el número, la fecha y la hora.
