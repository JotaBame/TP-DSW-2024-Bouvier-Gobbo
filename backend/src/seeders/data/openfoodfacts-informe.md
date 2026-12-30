# Open Food Facts: informe de la carga

Se leyeron 65903 filas: 12785 productos distintos y 2751 filas que no son productos (texto de la página web que vino pegado en algunos archivos). Se cargan 5308 productos en 168 tipos de alimento, con 65 nutrientes.
Este archivo lo arma `backend/scripts/import-openfoodfacts.py`; no se edita a mano.

## Productos con kcal estimadas (1879)

Se estimaron 1926 y se cargan 1879; los otros 47 son repetidos (ver la tabla de abajo).

El envase no trae las kcal. Se cargan con "(kcal estimadas)" en el nombre, sin nutrientes, y en el JSON cada uno dice de dónde sale su estimación (`kcalEstimadas`). Cuando la estimación es la mediana de un grupo, es de productos con kcal del envase y de la misma variante (light, descremado, integral, etc.).

| Método | Productos |
|---|---|
| Mediana de los productos del mismo tipo cuyo nombre empieza con la misma palabra | 983 |
| Mediana de los productos del mismo tipo cuyo nombre empieza con las mismas dos palabras | 365 |
| Mediana de los productos del mismo tipo | 293 |
| Mismo producto (misma marca y nombre) con kcal en otro código de barras | 226 |
| Misma marca, mismo tipo y nombre que empieza igual | 42 |
| Proteínas, carbohidratos y grasas del envase (4/4/9) | 17 |

Cuánto erra: a cada uno de los 1277 productos con kcal del envase (de 20 kcal o más) que entran en algún grupo se le estimaron las kcal como si no las tuviera, sin contarlo en su grupo, y se comparó con su envase. La mitad erra menos de 5 %; 67 % erra 10 % o menos y 81 % erra 20 % o menos. Varios de los errores grandes son envases mal cargados en Open Food Facts (por ejemplo, un dulce de leche con 64 kcal cada 100 g, que es el valor de una porción).

| Método | Productos medidos | Error mediano | Erran 20 % o menos |
|---|---|---|---|
| Mediana de los productos del mismo tipo cuyo nombre empieza con la misma palabra | 491 | 6 % | 79 % |
| Mediana de los productos del mismo tipo cuyo nombre empieza con las mismas dos palabras | 296 | 5 % | 84 % |
| Mismo producto (misma marca y nombre) con kcal en otro código de barras | 253 | 1 % | 84 % |
| Mediana de los productos del mismo tipo | 171 | 9 % | 77 % |
| Misma marca, mismo tipo y nombre que empieza igual | 66 | 3 % | 79 % |

## Productos que no se cargan (7477)

| Motivo | Productos |
|---|---|
| Sin kcal: no hay productos parecidos con kcal parecidas entre sí para estimarla | 3372 |
| Sin nombre en español ni en otro idioma con letras latinas | 2107 |
| Sin kcal: no tiene un tipo claro (quedaría en Otros) | 1630 |
| Porción de menos de 5 g o ml (pasarla a 100 agranda el redondeo del envase) | 55 |
| Medido en g en un tipo que se mide en ml | 42 |
| Alimento sólido medido en ml (dato mal cargado) | 40 |
| No es un alimento | 36 |
| Sin kcal: no se sabe si se mide en g o en ml | 36 |
| Valores por porción sin el tamaño de la porción | 33 |
| Las kcal no coinciden con proteínas, grasas y carbohidratos (casi siempre, porción o unidad mal cargada) | 31 |
| Más de 900 kcal cada 100 g | 8 |
| La porción de la tabla no coincide con la que dice el envase | 6 |
| Proteínas + grasas + carbohidratos suman más de 105 g cada 100 g | 5 |
| Proteínas, grasas o carbohidratos por encima de 100 g cada 100 g | 4 |
| Sin kcal: medido en g en un tipo que se mide en ml | 1 |
| Repetidos dentro de un tipo | 71 |

## Tipos de alimento

"Ya existía" quiere decir que el tipo viene de ARGENFOODS o del catálogo demo y los productos se suman ahí.
Los tipos "(no apto vegetarianos)" o "(no apto veganos)" juntan los productos cuyos ingredientes no encajan con las marcas del tipo del mismo nombre (por ejemplo, yogures con gelatina o carmín).

Unidad y porción salen de `backend/scripts/reference-portions.json`, que dice la fuente de cada una; "sin fuente" quiere decir que el tipo quedó en 100 g. En un tipo por unidad, la porción es lo que pesa una unidad.

| Tipo | Unidad | Porción | Fuente | Productos | Vegetariano | Vegano | Ya existía |
|---|---|---|---|---|---|---|---|
| Aceite de coco | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 11 | sí | sí |  |
| Aceite de girasol | g | 13 | la del tipo que ya existía | 2 | sí | sí | sí |
| Aceite de girasol en ml | ml | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 6 | sí | sí |  |
| Aceite de oliva | ml | 13 | la del tipo que ya existía | 53 | sí | sí | sí |
| Aceite de oliva en g | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 3 | sí | sí |  |
| Aceite mezcla | g | 13 | la del tipo que ya existía | 2 | sí | sí | sí |
| Aceite mezcla en ml | ml | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 23 | sí | sí |  |
| Aceituna negra | g | 20 | CAA: Aceituna: 20 g | 5 | sí | sí |  |
| Aceituna verde | g | 20 | la del tipo que ya existía | 11 | sí | sí | sí |
| Aceitunas | g | 20 | CAA: Aceituna: 20 g | 6 | sí | sí |  |
| Agua | ml | 200 | CAA: Bebidas sin alcohol: 200 ml (1 vaso) | 3 | sí | sí |  |
| Agua saborizada | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 12 | sí | sí |  |
| Alfajor | g | 40 | CAA: Brownies y alfajores: 40 g | 148 | no | no |  |
| Arroz | g | 50 | la del tipo que ya existía | 96 | sí | sí | sí |
| Arroz (no apto veganos) | g | 50 | CAA: Arroz crudo: 50 g (1/4 de taza) | 9 | sí | no |  |
| Arroz (no apto vegetarianos) | g | 50 | CAA: Arroz crudo: 50 g (1/4 de taza) | 4 | no | no |  |
| Arveja | g | 60 | la del tipo que ya existía | 17 | sí | sí | sí |
| Atún | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 35 | no | no |  |
| Avena | g | 30 | la del tipo que ya existía | 44 | sí | sí | sí |
| Avena (no apto veganos) | g | 30 | CAA: Avena arrollada: 30 g (2 cucharadas) | 5 | sí | no |  |
| Azúcar | g | 5 | CAA: Azúcar: 5 g (1 cucharita) | 6 | sí | sí |  |
| Barra de cereal | g | 30 | CAA: Barra de cereales con hasta 10% de grasa: 30 g | 55 | sí | no |  |
| Barra proteica | g | 46 | envases: Mediana de 40 envases: 46 g | 55 | sí | no |  |
| Bebida | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 19 | no | no |  |
| Bebida alcohólica | ml | 100 | sin fuente | 5 | no | no |  |
| Bebida energizante | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 10 | sí | sí |  |
| Bebida isotónica | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 8 | sí | sí |  |
| Bebida vegetal | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 11 | sí | sí |  |
| Bebida vegetal (no apto veganos) | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 1 | sí | no |  |
| Bizcochos | g | 30 | la del tipo que ya existía | 24 | no | no | sí |
| Budín y magdalenas | g | 60 | CAA: Bizcochuelos, budines y tortas: 60 g | 100 | no | no |  |
| Caballa | g | 60 | la del tipo que ya existía | 3 | no | no | sí |
| Cacao en polvo | g | 20 | CAA: Cacao y chocolate en polvo: 20 g (2 cucharadas) | 19 | sí | no |  |
| Café | g | 7 | envases: Mediana de 11 envases: 7 g | 19 | sí | sí |  |
| Café (no apto veganos) | g | 7 | envases: Mediana de 11 envases: 7 g | 3 | sí | no |  |
| Capuchino | g | 14 | envases: Mediana de 6 envases: 14 g | 7 | sí | no |  |
| Caramelos y golosinas | g | 20 | CAA: Caramelos, chupetines y pastillas: 20 g | 111 | no | no |  |
| Cereales de desayuno | g | 30 | CAA: Cereales para desayuno livianos: 30 g | 172 | sí | no |  |
| Cereales de desayuno (no apto vegetarianos) | g | 30 | CAA: Cereales para desayuno livianos: 30 g | 4 | no | no |  |
| Choclo | g | 130 | CAA: Jardineras y otras conservas de vegetales y legumbres: 130 g | 20 | sí | sí |  |
| Chocolate | g | 25 | CAA: Chocolates y bombones: 25 g | 237 | sí | no |  |
| Chocolate (no apto vegetarianos) | g | 25 | CAA: Chocolates y bombones: 25 g | 3 | no | no |  |
| Chorizo y morcilla | g | 50 | CAA: Chorizos y salchichas: 50 g | 3 | no | no |  |
| Comidas preparadas | g | 50 | envases: Mediana de 15 envases: 50 g | 16 | no | no |  |
| Crema de leche | g | 15 | CAA: Crema de leche: 15 g (1 cucharada y media) | 3 | sí | no |  |
| Crema de leche fluida | ml | 15 | CAA: Crema de leche: 15 g (1 cucharada y media) | 4 | sí | no |  |
| Dulce de batata | g | 40 | la del tipo que ya existía | 3 | sí | sí | sí |
| Dulce de leche | g | 20 | la del tipo que ya existía | 90 | sí | no | sí |
| Dulce de leche (no apto vegetarianos) | g | 20 | CAA: Dulces en pasta, incluido el de leche: 20 g (1 cucharada) | 2 | no | no |  |
| Dulce de membrillo | g | 40 | CAA: Dulces de corte: 40 g (1 rebanada) | 2 | sí | sí |  |
| Edulcorante | g | 100 | sin fuente | 12 | sí | sí |  |
| Edulcorante líquido | ml | 100 | sin fuente | 13 | sí | sí |  |
| Fiambres | g | 40 | CAA: Embutidos y fiambres: 40 g | 25 | no | no |  |
| Fideos | g | 80 | la del tipo que ya existía | 230 | sí | no | sí |
| Fideos (no apto vegetarianos) | g | 80 | CAA: Fideos y pastas secas: 80 g | 3 | no | no |  |
| Fideos instantáneos | g | 84 | envases: Mediana de 14 envases: 84 g | 14 | no | no |  |
| Frutas desecadas | g | 50 | CAA: Frutas deshidratadas: 50 g | 6 | sí | sí |  |
| Frutas desecadas (no apto veganos) | g | 50 | CAA: Frutas deshidratadas: 50 g | 1 | sí | no |  |
| Frutas en almíbar | g | 140 | CAA: Frutas en conserva: 140 g | 14 | sí | sí |  |
| Frutos rojos | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 20 | sí | sí |  |
| Frutos rojos (no apto veganos) | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 2 | sí | no |  |
| Frutos rojos (no apto vegetarianos) | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 2 | no | no |  |
| Frutos secos | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 49 | sí | sí |  |
| Frutos secos (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 1 | sí | no |  |
| Frutos secos (no apto vegetarianos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 1 | no | no |  |
| Galletas de arroz | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 46 | sí | sí |  |
| Galletas de arroz (no apto veganos) | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 11 | sí | no |  |
| Galletas de arroz (no apto vegetarianos) | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 1 | no | no |  |
| Galletitas | g | 30 | la del tipo que ya existía | 591 | no | no | sí |
| Garbanzo | g | 60 | la del tipo que ya existía | 9 | sí | sí | sí |
| Gaseosa | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 46 | sí | sí |  |
| Gelatina | g | 120 | CAA: Postres de gelatina listos: 120 g (1 unidad) | 13 | no | no |  |
| Hamburguesas | unidad | 80 | UBA: Hamburguesa industrial: 1 unidad, 80 g (la tabla del CAA también da 80 g) | 16 | no | no |  |
| Harina | g | 50 | CAA: Harinas de cereales: 50 g | 63 | sí | sí |  |
| Helado | g | 60 | CAA: Helados: 60 g (1 bocha) | 21 | no | no |  |
| Hongos | g | 50 | CAA: Vegetales en conserva (hongos, palmitos, etc.): 50 g | 4 | sí | sí |  |
| Huevo de gallina | unidad | 50 | la del tipo que ya existía | 4 | sí | no | sí |
| Hummus | g | 15 | envases: Mediana de 7 envases: 15 g | 7 | sí | sí |  |
| Jamón cocido | g | 40 | la del tipo que ya existía | 49 | no | no | sí |
| Jamón crudo | g | 40 | CAA: Embutidos y fiambres: 40 g | 2 | no | no |  |
| Jugo | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 98 | sí | sí |  |
| Jugo en polvo | g | 3 | UBA: Jugo en polvo (Tang): 3 g | 3 | sí | sí |  |
| Jugo en polvo (no apto veganos) | g | 3 | UBA: Jugo en polvo (Tang): 3 g | 1 | sí | no |  |
| Leche | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 28 | sí | no |  |
| Leche (no apto vegetarianos) | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 1 | no | no |  |
| Leche chocolatada | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 3 | sí | no |  |
| Leche chocolatada fluida | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 4 | sí | no |  |
| Leche en polvo | g | 25 | la del tipo que ya existía | 18 | sí | no | sí |
| Leche fluida | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 83 | sí | no |  |
| Leche fluida (no apto vegetarianos) | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 1 | no | no |  |
| Legumbres en conserva | g | 130 | CAA: Jardineras y otras conservas de vegetales y legumbres: 130 g | 1 | sí | sí |  |
| Lenteja | g | 60 | la del tipo que ya existía | 22 | sí | sí | sí |
| Lenteja (no apto vegetarianos) | g | 60 | CAA: Leguminosas secas: 60 g | 1 | no | no |  |
| Levadura | g | 35 | envases: Mediana de 5 envases: 35 g | 4 | sí | sí |  |
| Levadura (no apto veganos) | g | 35 | envases: Mediana de 5 envases: 35 g | 1 | sí | no |  |
| Manteca | g | 10 | la del tipo que ya existía | 36 | sí | no | sí |
| Mantequilla de maní | g | 20 | la del tipo que ya existía | 36 | sí | sí | sí |
| Mantequilla de maní (no apto veganos) | g | 20 | CAA: Pasta de maní: 20 g | 1 | sí | no |  |
| Maní | g | 15 | la del tipo que ya existía | 11 | sí | sí | sí |
| Maní (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 2 | sí | no |  |
| Margarina | g | 10 | la del tipo que ya existía | 1 | sí | no | sí |
| Mayonesa | g | 12 | la del tipo que ya existía | 38 | sí | no | sí |
| Medallones vegetales | g | 80 | CAA: Preparaciones a base de soja y milanesas de vegetales: 80 g | 33 | sí | no |  |
| Medallones vegetales (no apto vegetarianos) | g | 80 | CAA: Preparaciones a base de soja y milanesas de vegetales: 80 g | 12 | no | no |  |
| Mermelada | g | 20 | la del tipo que ya existía | 65 | sí | sí | sí |
| Mermelada (no apto vegetarianos) | g | 20 | CAA: Mermeladas y jaleas: 20 g (1 cucharada) | 6 | no | no |  |
| Miel | g | 20 | CAA: Miel y jarabes: 20 g | 41 | sí | no |  |
| Milanesas | g | 130 | CAA: Preparaciones de carne con harinas o rebozadas: 130 g | 20 | no | no |  |
| Mortadela | g | 40 | la del tipo que ya existía | 3 | no | no | sí |
| Otros | g | 100 | sin fuente | 255 | no | no |  |
| Otros líquidos | ml | 100 | sin fuente | 25 | no | no |  |
| Pan | g | 50 | la del tipo que ya existía | 283 | no | no | sí |
| Pan rallado | g | 30 | CAA: Pan rallado y rebozador: 30 g (3 cucharadas) | 9 | no | no |  |
| Papas congeladas | g | 85 | CAA: Papa prefrita congelada: 85 g | 5 | sí | sí |  |
| Pastas frescas y rellenas | g | 100 | CAA: Fideos y pastas frescas con o sin relleno: 100 g | 56 | no | no |  |
| Paté | g | 10 | CAA: Patés: 10 g (1 cucharita) | 7 | no | no |  |
| Pescado | g | 70 | envases: Mediana de 8 envases: 70 g | 11 | no | no |  |
| Pizza y prepizza | g | 40 | CAA: Masa para pizza: 40 g | 10 | no | no |  |
| Polenta | g | 50 | CAA: Harinas de cereales: 50 g | 5 | sí | sí |  |
| Pollo | g | 114 | la del tipo que ya existía | 8 | no | no | sí |
| Poroto | g | 60 | la del tipo que ya existía | 22 | sí | sí | sí |
| Postre | g | 120 | CAA: Postres lácteos: 120 g (1 unidad) | 23 | no | no |  |
| Premezcla | g | 40 | envases: Mediana de 11 envases: 40 g | 22 | no | no |  |
| Puré de frutas | g | 50 | CAA: Pulpa de frutas para postres: 50 g | 6 | sí | sí |  |
| Puré de papas | g | 100 | sin fuente | 5 | sí | no |  |
| Puré de papas (no apto vegetarianos) | g | 100 | sin fuente | 1 | no | no |  |
| Queso | g | 30 | la del tipo que ya existía | 104 | sí | no | sí |
| Queso (no apto vegetarianos) | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | 8 | no | no |  |
| Queso crema | g | 30 | la del tipo que ya existía | 50 | sí | no | sí |
| Queso crema (no apto vegetarianos) | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | 9 | no | no |  |
| Quinua | g | 45 | la del tipo que ya existía | 3 | sí | sí | sí |
| Rebozados de pollo | g | 130 | CAA: Preparaciones de carne con harinas o rebozadas: 130 g | 31 | no | no |  |
| Ricota | g | 30 | la del tipo que ya existía | 4 | sí | no | sí |
| Sal | g | 100 | sin fuente | 2 | sí | sí |  |
| Salame | g | 40 | la del tipo que ya existía | 4 | no | no | sí |
| Salchicha tipo Viena | g | 50 | la del tipo que ya existía | 18 | no | no | sí |
| Salmón | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 2 | no | no |  |
| Salsa de tomate | g | 60 | CAA: Salsa de tomate: 60 g (3 cucharadas) | 25 | sí | sí |  |
| Salsa de tomate (no apto veganos) | g | 60 | CAA: Salsa de tomate: 60 g (3 cucharadas) | 1 | sí | no |  |
| Salsas y aderezos | g | 12 | CAA: Ketchup y mostaza: 12 g (1 cucharada) | 61 | no | no |  |
| Salsas y aderezos líquidos | ml | 12 | CAA: Ketchup y mostaza: 12 g (1 cucharada) | 5 | no | no |  |
| Salvado | g | 10 | CAA: Salvado y germen de trigo: 10 g (1 cucharada) | 11 | sí | sí |  |
| Salvado (no apto veganos) | g | 10 | CAA: Salvado y germen de trigo: 10 g (1 cucharada) | 1 | sí | no |  |
| Sardinas | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 8 | no | no |  |
| Seitán | g | 100 | sin fuente | 2 | sí | sí |  |
| Semillas | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 27 | sí | sí |  |
| Semillas (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 1 | sí | no |  |
| Snacks | g | 25 | CAA: Productos para copetín: 25 g | 192 | sí | no |  |
| Snacks (no apto vegetarianos) | g | 25 | CAA: Productos para copetín: 25 g | 20 | no | no |  |
| Soja | g | 60 | la del tipo que ya existía | 3 | sí | sí | sí |
| Sopa | g | 19 | envases: Mediana de 9 envases: 19 g | 18 | no | no |  |
| Suplemento proteico | g | 31 | envases: Mediana de 33 envases: 31 g | 80 | sí | no |  |
| Suplemento proteico (no apto vegetarianos) | g | 31 | envases: Mediana de 33 envases: 31 g | 3 | no | no |  |
| Tapas para empanadas y tartas | g | 30 | CAA: Masa para empanadas y tartas: 30 g | 12 | no | no |  |
| Tofu | g | 40 | CAA: Tofu: 40 g (1 rebanada) | 10 | sí | sí |  |
| Tomate envasado | g | 60 | CAA: Puré o pulpa de vegetales, incluido tomate: 60 g | 41 | sí | sí |  |
| Tortillas y wraps | g | 55 | envases: Mediana de 15 envases: 55 g | 27 | no | no |  |
| Tostadas | g | 30 | CAA: Tostadas: 30 g | 84 | no | no |  |
| Té e infusiones | g | 100 | sin fuente | 9 | sí | sí |  |
| Verduras congeladas | g | 100 | envases: Mediana de 7 envases: 100 g | 11 | sí | sí |  |
| Verduras congeladas (no apto vegetarianos) | g | 100 | envases: Mediana de 7 envases: 100 g | 2 | no | no |  |
| Verduras en conserva | g | 50 | CAA: Vegetales en conserva (hongos, palmitos, etc.): 50 g | 7 | sí | sí |  |
| Vinagre | ml | 10 | envases: Mediana de 7 envases: 10 ml | 9 | sí | sí |  |
| Yerba mate | g | 50 | envases: Mediana de 15 envases: 50 g | 49 | sí | sí |  |
| Yogur | g | 200 | la del tipo que ya existía | 135 | sí | no | sí |
| Yogur (no apto vegetarianos) | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 99 | no | no |  |
| Yogur bebible | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 5 | sí | no |  |
| Yogur bebible (no apto vegetarianos) | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 2 | no | no |  |

## Valores de nutrientes que no se cargan (324)

El producto se carga igual, sin ese nutriente.

| Motivo | Valores |
|---|---|
| Alcohol: no viene en % vol de un producto medido en ml | 208 |
| Vitamina A: más de 10000 µg cada 100 g (unidad mal cargada) | 20 |
| Sodio: más de 40000 mg cada 100 g (unidad mal cargada) | 13 |
| Sal: más de 100 g cada 100 g (unidad mal cargada) | 12 |
| Vitamina D: más de 250 µg cada 100 g (unidad mal cargada) | 7 |
| Azúcares: más que carbohidratos | 6 |
| Fibra: el envase dice "menos de" un valor | 5 |
| Azúcares añadidos: más que carbohidratos | 5 |
| Ácido fólico: más de 5000 µg cada 100 g (unidad mal cargada) | 4 |
| Grasas saturadas: más que grasas | 4 |
| Vitamina C: más de 2000 mg cada 100 g (unidad mal cargada) | 4 |
| Hierro: más de 100 mg cada 100 g (unidad mal cargada) | 4 |
| Colesterol: más de 3000 mg cada 100 g (unidad mal cargada) | 3 |
| Azúcares: el envase dice "menos de" un valor | 3 |
| Niacina: más de 200 mg cada 100 g (unidad mal cargada) | 3 |
| Grasas monoinsaturadas: más que grasas | 2 |
| Magnesio: más de 1500 mg cada 100 g (unidad mal cargada) | 2 |
| Calcio: más de 3000 mg cada 100 g (unidad mal cargada) | 2 |
| AG C30:0 melísico: más que grasas | 1 |
| Sal: el envase dice "menos de" un valor | 1 |
| Sodio: el envase dice "menos de" un valor | 1 |
| Grasas trans: más que grasas | 1 |
| Alcohol: más de 100 g cada 100 g (unidad mal cargada) | 1 |
| Potasio: más de 10000 mg cada 100 g (unidad mal cargada) | 1 |
| Yodo: más de 2000 µg cada 100 g (unidad mal cargada) | 1 |
| Ácido pantoténico: más de 100 mg cada 100 g (unidad mal cargada) | 1 |
| Zinc: más de 100 mg cada 100 g (unidad mal cargada) | 1 |
| Cromo: más de 1000 µg cada 100 g (unidad mal cargada) | 1 |
| Cafeína: más de 5000 mg cada 100 g (unidad mal cargada) | 1 |
| Azúcares añadidos: más de 100 g cada 100 g (unidad mal cargada) | 1 |
| Grasas saturadas: el envase dice "menos de" un valor | 1 |
| Grasas trans: el envase dice "menos de" un valor | 1 |
| Colesterol: el envase dice "menos de" un valor | 1 |
| Tiamina: más de 50 mg cada 100 g (unidad mal cargada) | 1 |
| Azúcares: más de 100 g cada 100 g (unidad mal cargada) | 1 |

## Ejemplos de unidades mal cargadas (40)

- Galletitas con Avena y Chips de chocolate (8480017145444): Ácido fólico 102.564 g
- Galletitas de Limón con Chocolate (7791875000600): Colesterol 8.3 g
- Nutrisnack Gerber Banana-Fresa (7891000331613): Vitamina D 0.00077 g
- pepas (7792052180702): Ácido fólico 0.1 g
- Oreo (7622201735296): Vitamina A 0.0196875 g
- Terrabusi Variedad (7622201745561): Vitamina A 0.0433333 g
- Tody galletitas (7790380023432): Vitamina A 0.021 g
- Oreo Sabor Menta (7622202373046): Ácido fólico 0.09375 g
- Leche (7790787002528): Vitamina D 0.00065 g
- yogur entero natural (7798328480033): Magnesio 100 g
- Yogur con arándanos (7793913013306): Vitamina A 0.138 g
- Yogur con arándanos (7793913013306): Vitamina D 0.00106 g
- Leche Reducida Lactosa (7790742352002): Vitamina A 78 g
- yogur con frutas del bosque (7798136870088): Sal 128.75 g
- yogur con frutas del bosque (7798136870088): Sodio 51.5 g
- Yogur Natural (7798001563138): Sodio 67 g
- Yogur Deslactosado Frutilla (7791337010499): Vitamina D 0.85 g
- Leche larga vida clásica (7791720049686): Vitamina A 0.075 g
- Leche entera (7798125300367): Vitamina A 75 g
- Yogurt vainilla Ilolay +Proteína (7790787035717): Vitamina A 133 g
- Queso Cremoso (2020690042553): Sodio 107 g
- Vauquita (7798138290495): Sal 160 g
- Vauquita (7798138290495): Sodio 64 g
- Aceite puro de girasol (7790272001029): Vitamina A 0.553846 g
- Galletas de Arroz Crema & Ciboulette (7798199770059): Sodio 820 g
- Black Label (5000267023601): Alcohol 133.333 % vol
- lactal gde veneziana (7791708001514): Ácido fólico 0.03 g
- sal finas hierbas 70% menos sodio (7793433000459): Potasio 30.3 g
- sal finas hierbas 70% menos sodio (7793433000459): Yodo 0.0033 g
- Tiqle Sticks Strawberry taste (0715235567418): Vitamina D 0.000357143 g
- Tiqle Sticks Strawberry taste (0715235567418): Vitamina C 2.14286 g
- Tiqle Sticks Strawberry taste (0715235567418): Niacina 0.357143 g
- Tiqle Sticks Strawberry taste (0715235567418): Ácido pantoténico 0.357143 g
- Tiqle Sticks Strawberry taste (0715235567418): Calcio 7.07143 g
- Tiqle Sticks Strawberry taste (0715235567418): Hierro 0.201429 g
- Tiqle Sticks Strawberry taste (0715235567418): Magnesio 2.14286 g
- Tiqle Sticks Strawberry taste (0715235567418): Zinc 0.214286 g
- Tiqle Sticks Strawberry taste (0715235567418): Cromo 0.00142857 g
- Pipas clásicas (77965233): Sal 9750 g
- Pipas clásicas (77965233): Sodio 3900 g

## Repetidos dentro de un tipo (71)

- Aceite de oliva: Aceite de oliva (altavia) (kcal estimadas) (mismos valores, se carga una vez)
- Aceite de oliva: aceite de oliva (zuelo) (kcal estimadas) (mismos valores, se carga una vez)
- Aceite de oliva: Aceite de oliva virgen extra (oliovita) (kcal estimadas) (mismos valores, se carga una vez)
- Alfajor: Trillizos alfajor (Suschen) (mismos valores, se carga una vez)
- Alfajor: Alfajor Dulce de leche (la-quinta) (kcal estimadas) (mismos valores, se carga una vez)
- Avena: Avena Integral Tradicional (Quaker) (kcal estimadas) (mismos valores, se carga una vez)
- Barra proteica: Protein Bar (ENA) (mismo nombre y marca con otros valores; queda el más completo)
- Barra proteica: Protein Bar (ena) (kcal estimadas) (mismos valores, se carga una vez)
- Barra proteica: Protein Bar (ena) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (mismo nombre y marca con otros valores; queda el más completo)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Granola PowerMAX (grano max) (mismos valores, se carga una vez)
- Cereales de desayuno: Flow cereal (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Granola (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Granola (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Chocolate con Leche (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Chocolate para taza (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Cofler Rocklets (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de Leche (San Ignacio) (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de Leche Estilo Colonial (la-serenisima) (kcal estimadas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de leche (la-serenisima) (kcal estimadas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de leche (kcal estimadas) (mismos valores, se carga una vez)
- Fideos: Spaghetti (kcal estimadas) (mismos valores, se carga una vez)
- Fideos: Fideos (kcal estimadas) (mismos valores, se carga una vez)
- Frutos rojos: Frambuesas Bañadas (Águila) (mismo nombre y marca con otros valores; queda el más completo)
- Galletitas: Oreo (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Coquitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Serranitas (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: criollitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Coquitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Pepas con membrillo (9-de-oro) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Vainillas (Carrefour) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: pepas marca dia (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Vainillas (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Pepas (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Jugo: jugo y pulpa (havanna) (kcal estimadas) (mismos valores, se carga una vez)
- Leche: Leche (Carrefour) (mismo nombre y marca con otros valores; queda el más completo)
- Leche fluida: Leche parcialmente descremada (kcal estimadas) (mismos valores, se carga una vez)
- Mantequilla de maní: Pasta de Maní Natural (Maní King) (mismo nombre y marca con otros valores; queda el más completo)
- Mayonesa: Mayonesa Equilibrio (Livian) (mismo nombre y marca con otros valores; queda el más completo)
- Mermelada: Mermelada de Durazno Light (molto) (kcal estimadas) (mismos valores, se carga una vez)
- Miel: Miel (Cejamebel) (mismo nombre y marca con otros valores; queda el más completo)
- Miel: Miel (kcal estimadas) (mismos valores, se carga una vez)
- Otros: Almohaditas de Limon (Eatwell) (mismos valores, se carga una vez)
- Otros: Almohaditas de Frutillas (Eatwell) (mismos valores, se carga una vez)
- Otros: Amor (bagley) (mismo nombre y marca con otros valores; queda el más completo)
- Pan: pan (kcal estimadas) (mismos valores, se carga una vez)
- Pan: Pan Multicereal (kcal estimadas) (mismos valores, se carga una vez)
- Pan: Pan Lacteado (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Pastas frescas y rellenas: Ravioles Chinos (fu-bao) (kcal estimadas) (mismos valores, se carga una vez)
- Postre: Flan Casero Con Huevo (Flanchello) (mismo nombre y marca con otros valores; queda el más completo)
- Queso crema: Queso crema (Carrefour) (kcal estimadas) (mismos valores, se carga una vez)
- Salsa de tomate: Salsa Pomarola (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Ketchup (Hellmann's) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Salsa Tipo Casera Pizza (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Snacks: Nachos (Macritas) (mismo nombre y marca con otros valores; queda el más completo)
- Snacks: Tostitos Nachos (kcal estimadas) (mismos valores, se carga una vez)
- Suplemento proteico: Whey Protein (Star Nutrition) (mismo nombre y marca con otros valores; queda el más completo)
- Tomate envasado: Puré de tomate (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Tomate envasado: Puré de tomates (cica) (kcal estimadas) (mismos valores, se carga una vez)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismos valores, se carga una vez)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismo nombre y marca con otros valores; queda el más completo)
- Yogur: Yogurisimo firme vainilla (kcal estimadas) (mismos valores, se carga una vez)
