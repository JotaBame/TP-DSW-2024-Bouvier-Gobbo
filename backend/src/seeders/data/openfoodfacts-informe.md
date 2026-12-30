# Open Food Facts: informe de la carga

Se leyeron 65903 filas: 12785 productos distintos y 2751 filas que no son productos (texto de la página web que vino pegado en algunos archivos). Se cargan 8854 productos en 185 tipos de alimento, con 65 nutrientes.
Este archivo lo arma `backend/scripts/import-openfoodfacts.py`; no se edita a mano.

## Productos con kcal estimadas (5425)

Se estimaron 5562 y se cargan 5425; los otros 137 son repetidos (ver la tabla de abajo).

El envase no trae las kcal. Se cargan con "(kcal estimadas)" en el nombre, sin nutrientes, y en el JSON cada uno dice de dónde sale su estimación (`kcalEstimadas`). Cuando la estimación es la mediana de un grupo, es de productos con kcal del envase y de la misma variante (light, descremado, integral, etc.).

| Método | Productos |
|---|---|
| Estimación floja: mediana del subtipo o del tipo, posiblemente imprecisa | 2616 |
| Grupo de alimento específico (kcal-groups.json) | 1317 |
| Mediana de los productos del mismo tipo cuyo nombre empieza con la misma palabra | 979 |
| Mediana de los productos del mismo tipo cuyo nombre empieza con las mismas dos palabras | 365 |
| Mismo producto (misma marca y nombre) con kcal en otro código de barras | 226 |
| Misma marca, mismo tipo y nombre que empieza igual | 42 |
| Proteínas, carbohidratos y grasas del envase (4/4/9) | 17 |

Cuánto erra: a cada uno de los 2351 productos con kcal del envase (de 20 kcal o más) que entran en algún grupo se le estimaron las kcal como si no las tuviera, sin contarlo en su grupo, y se comparó con su envase. La mitad erra menos de 6 %; 66 % erra 10 % o menos y 82 % erra 20 % o menos. Varios de los errores grandes son envases mal cargados en Open Food Facts (por ejemplo, un dulce de leche con 64 kcal cada 100 g, que es el valor de una porción).
Las de la estimación floja ("kcal estimadas, posiblemente imprecisas" en el nombre) se miden aparte, con los 1919 productos con kcal del envase que los otros métodos no pueden estimar: la mitad erra menos de 16 %, 56 % erra 20 % o menos y uno de cada cuatro erra más de 39 %.


| Método | Productos medidos | Error mediano | Erran 20 % o menos |
|---|---|---|---|
| Grupo de alimento específico (kcal-groups.json) | 1244 | 6 % | 83 % |
| Mediana de los productos del mismo tipo cuyo nombre empieza con la misma palabra | 493 | 6 % | 79 % |
| Mediana de los productos del mismo tipo cuyo nombre empieza con las mismas dos palabras | 296 | 5 % | 84 % |
| Mismo producto (misma marca y nombre) con kcal en otro código de barras | 253 | 1 % | 84 % |
| Misma marca, mismo tipo y nombre que empieza igual | 65 | 3 % | 78 % |

### Grupos de alimentos específicos

Para los que no se pudieron estimar con productos parecidos de su tipo, se lee el nombre y la marca y se busca el alimento específico en `backend/scripts/kcal-groups.json` (alfajor, fideos secos, agua, vino...). Un grupo con kcal de envases se usa solo si la mitad de sus productos erra 15 % o menos y al menos 60 % erra 20 % o menos, estimando cada uno con los demás del grupo.

| Grupo | kcal cada 100 | De dónde sale | Error mediano | Erran 20 % o menos | Productos estimados |
|---|---|---|---|---|---|
| Agua sin sabor | 0 | El agua no tiene proteínas, grasas, carbohidratos ni alcohol, que son lo que aporta energía (factores 4/4/9/7) | - | - | 66 |
| Soda | 0 | La soda es agua con gas: no tiene proteínas, grasas, carbohidratos ni alcohol | - | - | 7 |
| Gaseosa sin azúcar | 0 | mediana de 8 productos del grupo con kcal del envase | 0 % | 88 % | 23 |
| Coca-Cola sabor original | 30 | Coca-Cola Argentina: 60 kcal por vaso de 200 ml | - | - | 16 |
| Vino tinto | 81 | Ministerio de Agricultura de España, estudio sobre la información nutricional del vino: vino tinto, 81 kcal cada 100 ml (promedio) | - | - | 24 |
| Vino blanco | 75 | Ministerio de Agricultura de España, estudio sobre la información nutricional del vino: vino blanco, 75 kcal cada 100 ml (promedio) | - | - | 4 |
| Vino dulce | 128 | Ministerio de Agricultura de España, estudio sobre la información nutricional del vino: vino dulce, 128 kcal cada 100 ml (promedio) | - | - | 2 |
| Bebida isotónica | 24 | mediana de 11 productos del grupo con kcal del envase | 4 % | 73 % | 17 |
| Bebida energizante | 45 | mediana de 8 productos del grupo con kcal del envase | 2 % | 88 % | 9 |
| Jugo de naranja listo | 41 | mediana de 12 productos del grupo con kcal del envase | 0 % | 92 % | 10 |
| Leche entera | 58 | mediana de 8 productos del grupo con kcal del envase | 2 % | 75 % | 8 |
| Leche descremada | 40 | mediana de 13 productos del grupo con kcal del envase | 0 % | 100 % | 4 |
| Alfajor | 408 | mediana de 140 productos del grupo con kcal del envase | 10 % | 76 % | 153 |
| Oblea | 489 | mediana de 16 productos del grupo con kcal del envase | 12 % | 88 % | 37 |
| Galletita dulce | 444 | mediana de 165 productos del grupo con kcal del envase | 7 % | 82 % | 161 |
| Caramelos duros | 384.5 | mediana de 8 productos del grupo con kcal del envase | 4 % | 100 % | 28 |
| Gomitas y marshmallows | 324 | mediana de 24 productos del grupo con kcal del envase | 15 % | 67 % | 32 |
| Chocolate en tableta | 523 | mediana de 76 productos del grupo con kcal del envase | 7 % | 76 % | 50 |
| Papas fritas de paquete | 528 | mediana de 34 productos del grupo con kcal del envase | 3 % | 91 % | 20 |
| Chizitos y palitos | 484 | mediana de 30 productos del grupo con kcal del envase | 8 % | 80 % | 75 |
| Maní | 483 | mediana de 40 productos del grupo con kcal del envase | 18 % | 65 % | no se usa: erra mucho o tiene pocos envases |
| Barra de cereal | 400 | mediana de 73 productos del grupo con kcal del envase | 10 % | 84 % | 41 |
| Cereal de desayuno | 378 | mediana de 60 productos del grupo con kcal del envase | 13 % | 80 % | 29 |
| Ketchup | 117 | mediana de 9 productos del grupo con kcal del envase | 12 % | 67 % | 14 |
| Queso rallado | 390 | mediana de 32 productos del grupo con kcal del envase | 11 % | 81 % | 28 |
| Mozzarella | 260 | mediana de 11 productos del grupo con kcal del envase | 14 % | 91 % | 10 |
| Tapas para empanadas | 271 | mediana de 9 productos del grupo con kcal del envase | 3 % | 78 % | 35 |
| Tapas para tarta | 325 | mediana de 6 productos del grupo con kcal del envase | 5 % | 100 % | 18 |
| Fideos secos | 340 | mediana de 81 productos del grupo con kcal del envase | 3 % | 91 % | 72 |
| Pastas frescas | 246.5 | mediana de 16 productos del grupo con kcal del envase | 10 % | 88 % | 23 |
| Harina y almidón | 338 | mediana de 27 productos del grupo con kcal del envase | 7 % | 67 % | 27 |
| Polenta | 348 | mediana de 4 productos del grupo con kcal del envase | 2 % | 100 % | 10 |
| Arroz | 344 | mediana de 98 productos del grupo con kcal del envase | 4 % | 91 % | 27 |
| Pan | 256 | mediana de 129 productos del grupo con kcal del envase | 7 % | 87 % | 34 |
| Pan rallado | 343 | mediana de 7 productos del grupo con kcal del envase | 2 % | 71 % | 13 |
| Tostadas | 363 | mediana de 43 productos del grupo con kcal del envase | 8 % | 79 % | 14 |
| Budín, bizcochuelo y magdalenas | 378 | mediana de 23 productos del grupo con kcal del envase | 9 % | 91 % | 61 |
| Cacao en polvo | 383 | mediana de 11 productos del grupo con kcal del envase | 3 % | 73 % | 18 |
| Proteína en polvo | 410 | mediana de 25 productos del grupo con kcal del envase | 3 % | 88 % | 22 |
| Tortillas y wraps | 284.5 | mediana de 20 productos del grupo con kcal del envase | 4 % | 90 % | 19 |
| Fruta en almíbar | 93.5 | mediana de 6 productos del grupo con kcal del envase | 14 % | 67 % | 13 |
| Manteca | 740 | mediana de 15 productos del grupo con kcal del envase | 3 % | 67 % | 6 |
| Aceite (en g) | 900 | ARGENFOODS: aceites de girasol, maíz, oliva y mezcla, 900 kcal cada 100 g | - | - | 5 |
| Grasa vacuna | 899 | ARGENFOODS: grasa vacuna, 899 kcal cada 100 g | - | - | 3 |
| Sal | 0 | La sal (cloruro de sodio) no tiene proteínas, grasas ni carbohidratos, que son lo que aporta energía | - | - | 28 |
| Huevo de codorniz | 174 | ARGENFOODS: huevo de codorniz, entero, crudo, 174 kcal cada 100 g | - | - | 1 |

## Productos que no se cargan (3931)

| Motivo | Productos |
|---|---|
| Sin nombre en español ni en otro idioma con letras latinas | 2107 |
| Sin kcal: no tiene un tipo claro (quedaría en Otros) | 1282 |
| Sin kcal: no hay al menos 3 productos del mismo tipo con kcal, o es un suplemento que casi no aporta energía | 86 |
| Porción de menos de 5 g o ml (pasarla a 100 agranda el redondeo del envase) | 55 |
| Medido en g en un tipo que se mide en ml | 42 |
| Alimento sólido medido en ml (dato mal cargado) | 40 |
| No es un alimento | 36 |
| Sin kcal: no se sabe si se mide en g o en ml | 34 |
| Valores por porción sin el tamaño de la porción | 33 |
| Las kcal no coinciden con proteínas, grasas y carbohidratos (casi siempre, porción o unidad mal cargada) | 31 |
| Más de 900 kcal cada 100 g | 8 |
| La porción de la tabla no coincide con la que dice el envase | 6 |
| Proteínas + grasas + carbohidratos suman más de 105 g cada 100 g | 5 |
| Proteínas, grasas o carbohidratos por encima de 100 g cada 100 g | 4 |
| Sin kcal: medido en g en un tipo que se mide en ml | 1 |
| Repetidos dentro de un tipo | 161 |

## Tipos de alimento

"Ya existía" quiere decir que el tipo viene de ARGENFOODS o del catálogo demo y los productos se suman ahí.
Los tipos "(no apto vegetarianos)" o "(no apto veganos)" juntan los productos cuyos ingredientes no encajan con las marcas del tipo del mismo nombre (por ejemplo, yogures con gelatina o carmín).

Unidad y porción salen de `backend/scripts/reference-portions.json`, que dice la fuente de cada una; "sin fuente" quiere decir que el tipo quedó en 100 g. En un tipo por unidad, la porción es lo que pesa una unidad.

| Tipo | Unidad | Porción | Fuente | Productos | Vegetariano | Vegano | Ya existía |
|---|---|---|---|---|---|---|---|
| Aceite de coco | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 11 | sí | sí |  |
| Aceite de girasol | g | 13 | la del tipo que ya existía | 2 | sí | sí | sí |
| Aceite de girasol en ml | ml | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 14 | sí | sí |  |
| Aceite de oliva | ml | 13 | la del tipo que ya existía | 56 | sí | sí | sí |
| Aceite de oliva en g | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 4 | sí | sí |  |
| Aceite mezcla | g | 13 | la del tipo que ya existía | 7 | sí | sí | sí |
| Aceite mezcla en ml | ml | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | 23 | sí | sí |  |
| Aceituna negra | g | 20 | CAA: Aceituna: 20 g | 10 | sí | sí |  |
| Aceituna verde | g | 20 | la del tipo que ya existía | 15 | sí | sí | sí |
| Aceitunas | g | 20 | CAA: Aceituna: 20 g | 13 | sí | sí |  |
| Agua | ml | 200 | CAA: Bebidas sin alcohol: 200 ml (1 vaso) | 84 | no | no |  |
| Agua saborizada | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 44 | sí | sí |  |
| Agua saborizada (no apto vegetarianos) | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 1 | no | no |  |
| Alfajor | g | 40 | CAA: Brownies y alfajores: 40 g | 307 | no | no |  |
| Arroz | g | 50 | la del tipo que ya existía | 120 | sí | sí | sí |
| Arroz (no apto veganos) | g | 50 | CAA: Arroz crudo: 50 g (1/4 de taza) | 12 | sí | no |  |
| Arroz (no apto vegetarianos) | g | 50 | CAA: Arroz crudo: 50 g (1/4 de taza) | 4 | no | no |  |
| Arveja | g | 60 | la del tipo que ya existía | 35 | sí | sí | sí |
| Atún | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 57 | no | no |  |
| Avena | g | 30 | la del tipo que ya existía | 44 | sí | sí | sí |
| Avena (no apto veganos) | g | 30 | CAA: Avena arrollada: 30 g (2 cucharadas) | 5 | sí | no |  |
| Azúcar | g | 5 | CAA: Azúcar: 5 g (1 cucharita) | 23 | sí | sí |  |
| Barra de cereal | g | 30 | CAA: Barra de cereales con hasta 10% de grasa: 30 g | 114 | sí | no |  |
| Barra de cereal (no apto vegetarianos) | g | 30 | CAA: Barra de cereales con hasta 10% de grasa: 30 g | 1 | no | no |  |
| Barra proteica | g | 46 | envases: Mediana de 40 envases: 46 g | 66 | sí | no |  |
| Barra proteica (no apto vegetarianos) | g | 46 | envases: Mediana de 40 envases: 46 g | 1 | no | no |  |
| Bebida | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 51 | no | no |  |
| Bebida alcohólica | ml | 100 | sin fuente | 120 | no | no |  |
| Bebida energizante | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 21 | no | no |  |
| Bebida isotónica | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 25 | sí | sí |  |
| Bebida vegetal | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 48 | sí | sí |  |
| Bebida vegetal (no apto veganos) | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 3 | sí | no |  |
| Bebida vegetal (no apto vegetarianos) | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 1 | no | no |  |
| Bizcochos | g | 30 | la del tipo que ya existía | 43 | no | no | sí |
| Budín y magdalenas | g | 60 | CAA: Bizcochuelos, budines y tortas: 60 g | 126 | no | no |  |
| Caballa | g | 60 | la del tipo que ya existía | 3 | no | no | sí |
| Cacao en polvo | g | 20 | CAA: Cacao y chocolate en polvo: 20 g (2 cucharadas) | 40 | no | no |  |
| Cacao en polvo (no apto veganos) | g | 20 | CAA: Cacao y chocolate en polvo: 20 g (2 cucharadas) | 1 | sí | no |  |
| Café | g | 7 | envases: Mediana de 11 envases: 7 g | 94 | sí | sí |  |
| Café (no apto veganos) | g | 7 | envases: Mediana de 11 envases: 7 g | 9 | sí | no |  |
| Capuchino | g | 14 | envases: Mediana de 6 envases: 14 g | 18 | sí | no |  |
| Caramelos y golosinas | g | 20 | CAA: Caramelos, chupetines y pastillas: 20 g | 221 | no | no |  |
| Caramelos y golosinas (no apto vegetarianos) | g | 20 | CAA: Caramelos, chupetines y pastillas: 20 g | 1 | no | no |  |
| Cereales de desayuno | g | 30 | CAA: Cereales para desayuno livianos: 30 g | 201 | no | no |  |
| Cereales de desayuno (no apto vegetarianos) | g | 30 | CAA: Cereales para desayuno livianos: 30 g | 4 | no | no |  |
| Choclo | g | 130 | CAA: Jardineras y otras conservas de vegetales y legumbres: 130 g | 29 | sí | sí |  |
| Chocolate | g | 25 | CAA: Chocolates y bombones: 25 g | 350 | sí | no |  |
| Chocolate (no apto veganos) | g | 25 | CAA: Chocolates y bombones: 25 g | 4 | sí | no |  |
| Chocolate (no apto vegetarianos) | g | 25 | CAA: Chocolates y bombones: 25 g | 5 | no | no |  |
| Chorizo y morcilla | g | 50 | CAA: Chorizos y salchichas: 50 g | 9 | no | no |  |
| Comidas preparadas | g | 50 | envases: Mediana de 15 envases: 50 g | 49 | no | no |  |
| Crema de leche | g | 15 | CAA: Crema de leche: 15 g (1 cucharada y media) | 3 | sí | no |  |
| Crema de leche fluida | ml | 15 | CAA: Crema de leche: 15 g (1 cucharada y media) | 15 | sí | no |  |
| Dulce de batata | g | 40 | la del tipo que ya existía | 7 | sí | sí | sí |
| Dulce de leche | g | 20 | la del tipo que ya existía | 97 | sí | no | sí |
| Dulce de leche (no apto vegetarianos) | g | 20 | CAA: Dulces en pasta, incluido el de leche: 20 g (1 cucharada) | 2 | no | no |  |
| Dulce de membrillo | g | 40 | CAA: Dulces de corte: 40 g (1 rebanada) | 2 | sí | sí |  |
| Edulcorante | g | 100 | sin fuente | 26 | sí | sí |  |
| Edulcorante líquido | ml | 100 | sin fuente | 50 | sí | sí |  |
| Fiambres | g | 40 | CAA: Embutidos y fiambres: 40 g | 41 | no | no |  |
| Fideos | g | 80 | la del tipo que ya existía | 259 | sí | no | sí |
| Fideos (no apto vegetarianos) | g | 80 | CAA: Fideos y pastas secas: 80 g | 4 | no | no |  |
| Fideos instantáneos | g | 84 | envases: Mediana de 14 envases: 84 g | 25 | no | no |  |
| Frutas desecadas | g | 50 | CAA: Frutas deshidratadas: 50 g | 10 | sí | sí |  |
| Frutas desecadas (no apto veganos) | g | 50 | CAA: Frutas deshidratadas: 50 g | 2 | sí | no |  |
| Frutas en almíbar | g | 140 | CAA: Frutas en conserva: 140 g | 30 | sí | sí |  |
| Frutos rojos | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 36 | sí | sí |  |
| Frutos rojos (no apto veganos) | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 2 | sí | no |  |
| Frutos rojos (no apto vegetarianos) | g | 140 | FDA: Frutas frescas o congeladas: 140 g | 3 | no | no |  |
| Frutos secos | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 59 | sí | sí |  |
| Frutos secos (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 4 | sí | no |  |
| Frutos secos (no apto vegetarianos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 1 | no | no |  |
| Galletas de arroz | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 43 | sí | sí |  |
| Galletas de arroz (no apto veganos) | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 12 | sí | no |  |
| Galletas de arroz (no apto vegetarianos) | g | 30 | CAA: Galletitas saladas o dulces: 30 g | 1 | no | no |  |
| Galletitas | g | 30 | la del tipo que ya existía | 808 | no | no | sí |
| Garbanzo | g | 60 | la del tipo que ya existía | 23 | sí | sí | sí |
| Garbanzo (no apto veganos) | g | 60 | CAA: Leguminosas secas: 60 g | 1 | sí | no |  |
| Garbanzo (no apto vegetarianos) | g | 60 | CAA: Leguminosas secas: 60 g | 1 | no | no |  |
| Gaseosa | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 140 | sí | sí |  |
| Gaseosa (no apto vegetarianos) | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 1 | no | no |  |
| Gelatina | g | 120 | CAA: Postres de gelatina listos: 120 g (1 unidad) | 43 | no | no |  |
| Grasa vacuna | g | 10 | la del tipo que ya existía | 3 | no | no | sí |
| Hamburguesas | unidad | 80 | UBA: Hamburguesa industrial: 1 unidad, 80 g (la tabla del CAA también da 80 g) | 42 | no | no |  |
| Harina | g | 50 | CAA: Harinas de cereales: 50 g | 96 | sí | sí |  |
| Helado | g | 60 | CAA: Helados: 60 g (1 bocha) | 51 | no | no |  |
| Hongos | g | 50 | CAA: Vegetales en conserva (hongos, palmitos, etc.): 50 g | 16 | sí | sí |  |
| Huevo de codorniz | g | 50 | la del tipo que ya existía | 1 | sí | no | sí |
| Huevo de gallina | unidad | 50 | la del tipo que ya existía | 30 | sí | no | sí |
| Huevo de gallina (no apto vegetarianos) | unidad | 50 | UBA: Huevo entero: 1 unidad, 50 g | 1 | no | no |  |
| Hummus | g | 15 | envases: Mediana de 7 envases: 15 g | 14 | sí | sí |  |
| Jamón cocido | g | 40 | la del tipo que ya existía | 54 | no | no | sí |
| Jamón crudo | g | 40 | CAA: Embutidos y fiambres: 40 g | 2 | no | no |  |
| Jugo | ml | 200 | CAA: Jugos y bebidas sin alcohol: 200 ml (1 vaso) | 155 | sí | sí |  |
| Jugo en polvo | g | 3 | UBA: Jugo en polvo (Tang): 3 g | 23 | sí | sí |  |
| Jugo en polvo (no apto veganos) | g | 3 | UBA: Jugo en polvo (Tang): 3 g | 1 | sí | no |  |
| Leche | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 30 | sí | no |  |
| Leche (no apto vegetarianos) | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 1 | no | no |  |
| Leche chocolatada | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 5 | sí | no |  |
| Leche chocolatada fluida | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 9 | sí | no |  |
| Leche en polvo | g | 25 | la del tipo que ya existía | 38 | sí | no | sí |
| Leche en polvo (no apto vegetarianos) | g | 25 | envases: Mediana de 16 envases: 25 g | 2 | no | no |  |
| Leche fluida | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 124 | sí | no |  |
| Leche fluida (no apto vegetarianos) | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 2 | no | no |  |
| Legumbres en conserva | g | 130 | CAA: Jardineras y otras conservas de vegetales y legumbres: 130 g | 1 | sí | sí |  |
| Lenteja | g | 60 | la del tipo que ya existía | 39 | sí | sí | sí |
| Lenteja (no apto vegetarianos) | g | 60 | CAA: Leguminosas secas: 60 g | 1 | no | no |  |
| Levadura | g | 35 | envases: Mediana de 5 envases: 35 g | 11 | sí | sí |  |
| Levadura (no apto veganos) | g | 35 | envases: Mediana de 5 envases: 35 g | 1 | sí | no |  |
| Manteca | g | 10 | la del tipo que ya existía | 44 | sí | no | sí |
| Mantequilla de maní | g | 20 | la del tipo que ya existía | 37 | sí | sí | sí |
| Mantequilla de maní (no apto veganos) | g | 20 | CAA: Pasta de maní: 20 g | 2 | sí | no |  |
| Maní | g | 15 | la del tipo que ya existía | 47 | sí | sí | sí |
| Maní (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 9 | sí | no |  |
| Maní (no apto vegetarianos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 3 | no | no |  |
| Margarina | g | 10 | la del tipo que ya existía | 1 | sí | no | sí |
| Mayonesa | g | 12 | la del tipo que ya existía | 68 | sí | no | sí |
| Medallones vegetales | g | 80 | CAA: Preparaciones a base de soja y milanesas de vegetales: 80 g | 58 | sí | no |  |
| Medallones vegetales (no apto vegetarianos) | g | 80 | CAA: Preparaciones a base de soja y milanesas de vegetales: 80 g | 15 | no | no |  |
| Mermelada | g | 20 | la del tipo que ya existía | 144 | sí | sí | sí |
| Mermelada (no apto vegetarianos) | g | 20 | CAA: Mermeladas y jaleas: 20 g (1 cucharada) | 7 | no | no |  |
| Miel | g | 20 | CAA: Miel y jarabes: 20 g | 43 | sí | no |  |
| Milanesas | g | 130 | CAA: Preparaciones de carne con harinas o rebozadas: 130 g | 56 | no | no |  |
| Mortadela | g | 40 | la del tipo que ya existía | 6 | no | no | sí |
| Otros | g | 100 | sin fuente | 255 | no | no |  |
| Otros líquidos | ml | 100 | sin fuente | 25 | no | no |  |
| Pan | g | 50 | la del tipo que ya existía | 320 | no | no | sí |
| Pan rallado | g | 30 | CAA: Pan rallado y rebozador: 30 g (3 cucharadas) | 23 | no | no |  |
| Papas congeladas | g | 85 | CAA: Papa prefrita congelada: 85 g | 12 | sí | sí |  |
| Pastas frescas y rellenas | g | 100 | CAA: Fideos y pastas frescas con o sin relleno: 100 g | 87 | no | no |  |
| Paté | g | 10 | CAA: Patés: 10 g (1 cucharita) | 13 | no | no |  |
| Pescado | g | 70 | envases: Mediana de 8 envases: 70 g | 27 | no | no |  |
| Pizza y prepizza | g | 40 | CAA: Masa para pizza: 40 g | 24 | no | no |  |
| Polenta | g | 50 | CAA: Harinas de cereales: 50 g | 15 | no | no |  |
| Pollo | g | 114 | la del tipo que ya existía | 23 | no | no | sí |
| Poroto | g | 60 | la del tipo que ya existía | 34 | sí | sí | sí |
| Postre | g | 120 | CAA: Postres lácteos: 120 g (1 unidad) | 91 | no | no |  |
| Premezcla | g | 40 | envases: Mediana de 11 envases: 40 g | 29 | no | no |  |
| Puré de frutas | g | 50 | CAA: Pulpa de frutas para postres: 50 g | 10 | sí | sí |  |
| Puré de papas | g | 100 | sin fuente | 19 | sí | no |  |
| Puré de papas (no apto vegetarianos) | g | 100 | sin fuente | 1 | no | no |  |
| Queso | g | 30 | la del tipo que ya existía | 247 | sí | no | sí |
| Queso (no apto vegetarianos) | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | 14 | no | no |  |
| Queso crema | g | 30 | la del tipo que ya existía | 91 | sí | no | sí |
| Queso crema (no apto vegetarianos) | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | 26 | no | no |  |
| Quinua | g | 45 | la del tipo que ya existía | 6 | sí | sí | sí |
| Rebozados de pollo | g | 130 | CAA: Preparaciones de carne con harinas o rebozadas: 130 g | 32 | no | no |  |
| Ricota | g | 30 | la del tipo que ya existía | 5 | sí | no | sí |
| Sal | g | 100 | sin fuente | 30 | sí | sí |  |
| Salame | g | 40 | la del tipo que ya existía | 8 | no | no | sí |
| Salchicha tipo Viena | g | 50 | la del tipo que ya existía | 33 | no | no | sí |
| Salmón | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 2 | no | no |  |
| Salsa de tomate | g | 60 | CAA: Salsa de tomate: 60 g (3 cucharadas) | 26 | sí | sí |  |
| Salsa de tomate (no apto veganos) | g | 60 | CAA: Salsa de tomate: 60 g (3 cucharadas) | 1 | sí | no |  |
| Salsas y aderezos | g | 12 | CAA: Ketchup y mostaza: 12 g (1 cucharada) | 156 | no | no |  |
| Salsas y aderezos líquidos | ml | 12 | CAA: Ketchup y mostaza: 12 g (1 cucharada) | 17 | no | no |  |
| Salvado | g | 10 | CAA: Salvado y germen de trigo: 10 g (1 cucharada) | 15 | sí | sí |  |
| Salvado (no apto veganos) | g | 10 | CAA: Salvado y germen de trigo: 10 g (1 cucharada) | 1 | sí | no |  |
| Sardinas | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | 13 | no | no |  |
| Seitán | g | 100 | sin fuente | 2 | sí | sí |  |
| Semillas | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 39 | sí | sí |  |
| Semillas (no apto veganos) | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | 1 | sí | no |  |
| Snacks | g | 25 | CAA: Productos para copetín: 25 g | 373 | sí | no |  |
| Snacks (no apto vegetarianos) | g | 25 | CAA: Productos para copetín: 25 g | 33 | no | no |  |
| Soja | g | 60 | la del tipo que ya existía | 6 | sí | sí | sí |
| Sopa | g | 19 | envases: Mediana de 9 envases: 19 g | 69 | no | no |  |
| Suplemento proteico | g | 31 | envases: Mediana de 33 envases: 31 g | 102 | sí | no |  |
| Suplemento proteico (no apto vegetarianos) | g | 31 | envases: Mediana de 33 envases: 31 g | 7 | no | no |  |
| Tapas para empanadas y tartas | g | 30 | CAA: Masa para empanadas y tartas: 30 g | 79 | no | no |  |
| Tofu | g | 40 | CAA: Tofu: 40 g (1 rebanada) | 16 | sí | sí |  |
| Tomate envasado | g | 60 | CAA: Puré o pulpa de vegetales, incluido tomate: 60 g | 61 | sí | sí |  |
| Tortillas y wraps | g | 55 | envases: Mediana de 15 envases: 55 g | 37 | no | no |  |
| Tostadas | g | 30 | CAA: Tostadas: 30 g | 96 | no | no |  |
| Té e infusiones | g | 100 | sin fuente | 84 | sí | sí |  |
| Té e infusiones (no apto veganos) | g | 100 | sin fuente | 2 | sí | no |  |
| Verduras congeladas | g | 100 | envases: Mediana de 7 envases: 100 g | 19 | sí | sí |  |
| Verduras congeladas (no apto vegetarianos) | g | 100 | envases: Mediana de 7 envases: 100 g | 2 | no | no |  |
| Verduras en conserva | g | 50 | CAA: Vegetales en conserva (hongos, palmitos, etc.): 50 g | 10 | sí | sí |  |
| Vinagre | ml | 10 | envases: Mediana de 7 envases: 10 ml | 41 | sí | sí |  |
| Yerba mate | g | 50 | envases: Mediana de 15 envases: 50 g | 102 | sí | sí |  |
| Yerba mate (no apto veganos) | g | 50 | envases: Mediana de 15 envases: 50 g | 1 | sí | no |  |
| Yogur | g | 200 | la del tipo que ya existía | 232 | sí | no | sí |
| Yogur (no apto vegetarianos) | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 106 | no | no |  |
| Yogur bebible | ml | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | 8 | sí | no |  |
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

## Repetidos dentro de un tipo (161)

- Aceite de oliva: Aceite de oliva (altavia) (kcal estimadas) (mismos valores, se carga una vez)
- Aceite de oliva: aceite de oliva (zuelo) (kcal estimadas) (mismos valores, se carga una vez)
- Aceite de oliva: Aceite de oliva virgen extra (oliovita) (kcal estimadas) (mismos valores, se carga una vez)
- Agua: Benedictino (kcal estimadas) (mismos valores, se carga una vez)
- Agua: Villavicencio Sin Gas (kcal estimadas) (mismos valores, se carga una vez)
- Agua: Villavicencio Sin Gas (kcal estimadas) (mismos valores, se carga una vez)
- Agua saborizada: Villa del Sur Levite - Sabor a Pomelo Rosado (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Alfajor: Trillizos alfajor (Suschen) (mismos valores, se carga una vez)
- Alfajor: Alfajor Dulce de leche (la-quinta) (kcal estimadas) (mismos valores, se carga una vez)
- Alfajor: Marmoladas (fantoche) (kcal estimadas) (mismos valores, se carga una vez)
- Alfajor: Alfajor (kcal estimadas) (mismos valores, se carga una vez)
- Alfajor: Alfajor (kcal estimadas) (mismos valores, se carga una vez)
- Atún: Atun (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Avena: Avena Integral Tradicional (Quaker) (kcal estimadas) (mismos valores, se carga una vez)
- Barra proteica: Protein Bar (ENA) (mismo nombre y marca con otros valores; queda el más completo)
- Barra proteica: Protein Bar (ena) (kcal estimadas) (mismos valores, se carga una vez)
- Barra proteica: Protein Bar (ena) (kcal estimadas) (mismos valores, se carga una vez)
- Bebida alcohólica: GIN ACONCAHUA (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida alcohólica: Fernet Branca (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida alcohólica: Heineken (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida alcohólica: Cerveza (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida vegetal: Leche de Almendras (ades) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida vegetal: Almond milk (Silk) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Bebida vegetal (no apto vegetarianos): Ades Chocolatada (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Budín y magdalenas: Brownies exquisita (kcal estimadas) (mismos valores, se carga una vez)
- Budín y magdalenas: Vainillas (Carrefour) (kcal estimadas) (mismos valores, se carga una vez)
- Budín y magdalenas: Vainillas (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (mismo nombre y marca con otros valores; queda el más completo)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cacao en polvo: Nesquik (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Café: Nescafé Gold (Nestlé) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Café: Nescafé Tradición (Nestlé) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Café: cafe (dolca) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Café: Dolca original (Nescafé) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Capuchino: Capuccino (la-virginia) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Caramelos y golosinas: Halls mentol (kcal estimadas) (mismos valores, se carga una vez)
- Caramelos y golosinas: Marshmallows (buffys) (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Granola PowerMAX (grano max) (mismos valores, se carga una vez)
- Cereales de desayuno: Trix (Nestlé) (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Chocoarroz (kcal estimadas) (mismos valores, se carga una vez)
- Cereales de desayuno: Flow cereal (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Cereales de desayuno: Granola (kcal estimadas) (mismo nombre y marca con otros valores; queda el más completo)
- Cereales de desayuno: Granola (kcal estimadas) (mismos valores, se carga una vez)
- Choclo: Choclo (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Chocolate: Chocolate con Leche (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Chocolate para taza (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Bon o bon (kcal estimadas) (mismos valores, se carga una vez)
- Chocolate: Cofler Rocklets (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Comidas preparadas: Empanada De Jamon Y Queso (coto) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Comidas preparadas: Empanada De Carne (coto) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Comidas preparadas: Empanada De Carne (coto) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Crema de leche fluida: Crema de leche (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Crema de leche fluida: Crema de leche (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de Leche (San Ignacio) (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de Leche Estilo Colonial (la-serenisima) (kcal estimadas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de leche (la-serenisima) (kcal estimadas) (mismos valores, se carga una vez)
- Dulce de leche: Dulce de leche (kcal estimadas) (mismos valores, se carga una vez)
- Fideos: Spaghetti (kcal estimadas) (mismos valores, se carga una vez)
- Fideos: Fideos (kcal estimadas) (mismos valores, se carga una vez)
- Fideos: Spaguetti sol pampeano (kcal estimadas) (mismos valores, se carga una vez)
- Fideos instantáneos: Ramen de Naruto (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Frutas en almíbar: Ananá en rodajas (kcal estimadas) (mismos valores, se carga una vez)
- Frutos rojos: Frambuesas Bañadas (Águila) (mismo nombre y marca con otros valores; queda el más completo)
- Galletitas: Mellizas (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Terrabusi variedad (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Coquitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Serranitas (arcor) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: criollitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Coquitas (bagley) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Pepas con membrillo (9-de-oro) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Biscuits (soriano) (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: NS Galletas (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Galletitas: Integra (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Galletitas: pepas marca dia (kcal estimadas) (mismos valores, se carga una vez)
- Galletitas: Pepas (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Gaseosa: Sprite (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Gaseosa: pepsi (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Hamburguesas: Burger Supercongeladas (cuisine-co) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Jugo: Cepita del Valle (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Jugo: jugo y pulpa (havanna) (kcal estimadas) (mismos valores, se carga una vez)
- Jugo en polvo: jugo en polvo (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Jugo en polvo: jugo en polvo (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Leche: Leche (Carrefour) (mismo nombre y marca con otros valores; queda el más completo)
- Leche en polvo: leche en polvo (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Leche fluida: Leche Larga Vida Liviana (la-serenisima) (kcal estimadas) (mismos valores, se carga una vez)
- Leche fluida: Leche parcialmente descremada (kcal estimadas) (mismos valores, se carga una vez)
- Lenteja: Lentejas (arcor) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Lenteja: Lentejas (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mantequilla de maní: Pasta de Maní Natural (Maní King) (mismo nombre y marca con otros valores; queda el más completo)
- Maní: Maní pelado salado (krachitos) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Maní (no apto veganos): Honey Roasted (dec) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mayonesa: Mayonesa Equilibrio (Livian) (mismo nombre y marca con otros valores; queda el más completo)
- Mayonesa: Mayonesa (d-fiesta) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mayonesa: Mayonesa (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mayonesa: Mayonesa (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mermelada: Mermelada (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mermelada: Mermelada (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Mermelada: Mermelada de Durazno Light (molto) (kcal estimadas) (mismos valores, se carga una vez)
- Mermelada: Mermelada (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Miel: Miel (Cejamebel) (mismo nombre y marca con otros valores; queda el más completo)
- Miel: Miel (kcal estimadas) (mismos valores, se carga una vez)
- Otros: Almohaditas de Limon (Eatwell) (mismos valores, se carga una vez)
- Otros: Almohaditas de Frutillas (Eatwell) (mismos valores, se carga una vez)
- Otros: Amor (bagley) (mismo nombre y marca con otros valores; queda el más completo)
- Pan: pan (kcal estimadas) (mismos valores, se carga una vez)
- Pan: Pan Multicereal (kcal estimadas) (mismos valores, se carga una vez)
- Pan: Pan Lacteado (dia) (kcal estimadas) (mismos valores, se carga una vez)
- Pastas frescas y rellenas: Lasagna (matarazzo) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Pastas frescas y rellenas: Ravioles Chinos (fu-bao) (kcal estimadas) (mismos valores, se carga una vez)
- Poroto: Porotos (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Postre: Flan Casero Con Huevo (Flanchello) (mismo nombre y marca con otros valores; queda el más completo)
- Postre: Flan casero (sancor) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Postre: Postre sabor chocolate (dia) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Postre: Postre sabor chocolate (dia) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso: Cremoso (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso: Pategras (la-serenisima) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso: Queso Tybo (La Paulina) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso: Queso para untar Patagonia (tonadita) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso: Fetas sabor cheddar (tonadita) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso crema: Queso crema (Carrefour) (kcal estimadas) (mismos valores, se carga una vez)
- Queso crema (no apto vegetarianos): Casancrem Light (la-serenisima) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Queso crema (no apto vegetarianos): Casancrem Light (la-serenisima) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsa de tomate: Salsa Pomarola (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Ketchup (Hellmann's) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Salsa Tipo Casera Pizza (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Salsa de soja (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: Salsati (la-campagnola) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: Salsa golf (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: Salsa Barbacoa (Hellmann's) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: Pipas barbacoa (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: Tahiti salsa de Soja (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Salsas y aderezos: American Ketchup (kansas) (kcal estimadas) (mismos valores, se carga una vez)
- Salvado: hogareña salvado (arcor) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Snacks: Nachos (Macritas) (mismo nombre y marca con otros valores; queda el más completo)
- Snacks: Pringles (kcal estimadas) (mismo nombre y marca con otros valores; queda el más completo)
- Snacks: Saladix calabresa (kcal estimadas) (mismos valores, se carga una vez)
- Snacks: Snack de ramen (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Snacks: Lay's (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Snacks: Snack de ramen (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Snacks: Takis Xplosion (barcel) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Snacks: Tostitos Nachos (kcal estimadas) (mismos valores, se carga una vez)
- Snacks: Pehuamar acanaladas 90g (kcal estimadas) (mismos valores, se carga una vez)
- Snacks: Crunchips (-) (kcal estimadas) (mismos valores, se carga una vez)
- Sopa: caldo de verduras (Knorr) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Suplemento proteico: Whey Protein (Star Nutrition) (mismo nombre y marca con otros valores; queda el más completo)
- Tapas para empanadas y tartas: Salteña criolla (kcal estimadas) (mismos valores, se carga una vez)
- Tomate envasado: Puré de tomate (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Tomate envasado: Puré de tomates (cica) (kcal estimadas) (mismos valores, se carga una vez)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismos valores, se carga una vez)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismo nombre y marca con otros valores; queda el más completo)
- Té e infusiones: Te (La Virginia) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Té e infusiones: Te (jumala) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Té e infusiones: Mate cocido Nory (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Vinagre: Vinagre de Manzana (favinco) (kcal estimadas, posiblemente imprecisas) (mismos valores, se carga una vez)
- Yogur: Yogurisimo firme vainilla (kcal estimadas) (mismos valores, se carga una vez)
