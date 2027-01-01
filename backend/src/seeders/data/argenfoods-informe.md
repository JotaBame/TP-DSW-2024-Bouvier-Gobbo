# ARGENFOODS: informe de la carga

Se cargan 197 tipos de alimento con 471 variedades y 36 nutrientes.
Este archivo lo arma `backend/scripts/import-food-data.py`; no se edita a mano.

## Unidad, porción y vegano o vegetariano por tipo

Unidad y porción salen de `backend/scripts/reference-portions.json`, que dice la fuente de cada una; "sin fuente" quiere decir que el tipo quedó en 100 g. En un tipo por unidad, la porción es lo que pesa una unidad.

| Tipo | Unidad | Porción | Fuente | Vegetariano | Vegano |
|---|---|---|---|---|---|
| Abadejo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Aceite de canola | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | sí | sí |
| Aceite de girasol | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | sí | sí |
| Aceite de maíz | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | sí | sí |
| Aceite de oliva | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada) | sí | sí |
| Aceite de uva | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | sí | sí |
| Aceite mezcla | g | 13 | CAA: Aceites vegetales: 13 ml (1 cucharada); los envases en gramos dicen 13 g | sí | sí |
| Aceituna de monte | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Aceituna verde | g | 20 | CAA: Aceituna: 20 g | sí | sí |
| Acelga | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Achicoria | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Achira | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Ajo | g | 4 | FDA: Verduras para dar sabor (como el perejil): 4 g | sí | sí |
| Alcaucil | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Alfalfa | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Amaranto | g | 45 | CAA: Cereales integrales crudos: 45 g | sí | sí |
| Amarillo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Ananá | g | 112 | FDA frutas: 2 rodajas: 112 g | sí | sí |
| Ananá enlatado | g | 140 | CAA: Frutas en conserva: 140 g | sí | sí |
| Ancho | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Anchoa | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Anchoita | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Armado | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Arroz | g | 50 | CAA: Arroz crudo: 50 g (1/4 de taza) | sí | sí |
| Arveja | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Avellana | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | sí | sí |
| Avena | g | 30 | CAA: Avena arrollada: 30 g (2 cucharadas) | sí | sí |
| Banana | unidad | 130 | UBA: Banana mediana: 130 g | sí | sí |
| Batata | g | 180 | UBA: Batata mediana, 180 g | sí | sí |
| Berenjena | unidad | 250 | UBA: Berenjena mediana, 250 g | sí | sí |
| Berro (hojas y tallo) | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Besugo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Bizcochos | g | 30 | CAA: Galletitas saladas o dulces: 30 g | no | no |
| Boga | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Bonito | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Brócoli | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Brótola | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Caballa | g | 60 | CAA: Atún, sardina, caballa y otros pescados (en conserva): 60 g | no | no |
| Calamar | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Camarón | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Cardo (penca y hojas) | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Castaña de Pará | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | sí | sí |
| Castañeta | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Cebada | g | 45 | CAA: Cereales integrales crudos: 45 g | sí | sí |
| Cebolla blanca | unidad | 120 | UBA: Cebolla mediana, 120 g | sí | sí |
| Centeno | g | 50 | CAA: Harinas de cereales: 50 g | sí | sí |
| Centolla | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Cerdo | g | 114 | USDA: Cortes de carne o ave, crudos: 114 g | no | no |
| Cereza | unidad | 6.67 | FDA frutas: 21 cerezas: 140 g (6,67 g cada una) | sí | sí |
| Chaucha | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Chocolatín | g | 25 | CAA: Chocolates y bombones: 25 g | sí | no |
| Ciruela | unidad | 60 | UBA: Ciruela mediana: 60 g | sí | sí |
| Ciruela pasa | g | 50 | CAA: Frutas deshidratadas: 50 g | sí | sí |
| Clara de huevo | unidad | 35 | UBA: Clara: 1 unidad, 35 g | sí | no |
| Coco | g | 100 | sin fuente | sí | sí |
| Coliflor | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Congrio | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Cordero | g | 114 | USDA: Cortes de carne o ave, crudos: 114 g | no | no |
| Cornalito | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Corvina blanca | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Corvina negra | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Damasco | unidad | 30 | UBA: Damasco mediano, 30 g | sí | sí |
| Diente de león | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Doca | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Dorado | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Dulce de batata | g | 40 | CAA: Dulces de corte: 40 g (1 rebanada) | sí | sí |
| Dulce de leche | g | 20 | CAA: Dulces en pasta, incluido el de leche: 20 g (1 cucharada) | sí | no |
| Durazno | unidad | 150 | UBA: Durazno mediano: 150 g | sí | sí |
| Durazno envasado | g | 140 | CAA: Frutas en conserva: 140 g | sí | sí |
| Escarola crespa | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Esparrago | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Espinaca | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Fideos | g | 80 | CAA: Fideos y pastas secas: 80 g | sí | no |
| Frutilla | unidad | 10 | UBA: Frutilla mediana: 10 g | sí | sí |
| Galletitas | g | 30 | CAA: Galletitas saladas o dulces: 30 g | no | no |
| Garbanzo | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Gatuso | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Granada | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Grasa de cerdo | g | 10 | CAA: Manteca, margarina y grasas: 10 g (1 cucharada) | no | no |
| Grasa vacuna | g | 10 | CAA: Manteca, margarina y grasas: 10 g (1 cucharada) | no | no |
| Guaraniná | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Habas | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Higo | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Hinojo | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Huevo de codorniz | g | 50 | FDA: Huevos de cualquier tamaño: 50 g | sí | no |
| Huevo de gallina | unidad | 50 | UBA: Huevo entero: 1 unidad, 50 g | sí | no |
| Jamón cocido | g | 40 | CAA: Embutidos y fiambres: 40 g | no | no |
| Jurel | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Kaki | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Kinoto | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Langostino | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Leche condensada | g | 20 | CAA: Leche condensada y jarabes: 20 g | sí | no |
| Leche de burra | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Leche de cabra | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Leche de oveja | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Leche de vaca | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Leche de vaca parcialm. descremada | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Leche en polvo | g | 25 | envases: Mediana de 16 envases: 25 g | sí | no |
| Leche humana | g | 200 | CAA: Leche fluida, todos los tipos: 200 ml (1 vaso) | sí | no |
| Lengua de vaca | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Lenguado | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Lenteja | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Limón | unidad | 58 | FDA frutas: Limón mediano: 58 g | sí | sí |
| Lisa | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Lomo ahumado de cerdo | g | 40 | CAA: Embutidos y fiambres: 40 g | no | no |
| Lupino andino | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Maiz | g | 50 | CAA: Maíz blanco, locro (crudo): 50 g | sí | sí |
| Maiz amarillo | g | 50 | CAA: Maíz blanco, locro (crudo): 50 g | sí | sí |
| Manteca | g | 10 | CAA: Manteca, margarina y grasas: 10 g (1 cucharada) | sí | no |
| Manzana | unidad | 200 | UBA: Manzana mediana, 200 g | sí | sí |
| Maní | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | sí | sí |
| Margarina | g | 10 | CAA: Manteca, margarina y grasas: 10 g (1 cucharada) | sí | no |
| Mastuerzo | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Mastuerzo (hoja y pecíolo) | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Mayonesa | g | 12 | CAA: Mayonesa: 12 g (1 cucharada) | sí | no |
| Mburucuyá | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Mejillón | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Melón | g | 134 | FDA frutas: 1/4 de melón mediano: 134 g | sí | sí |
| Membrillo | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Merluza | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Mermelada | g | 20 | CAA: Mermeladas y jaleas: 20 g (1 cucharada) | sí | sí |
| Mero | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Moncholo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Mora | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Mortadela | g | 40 | CAA: Embutidos y fiambres: 40 g | no | no |
| Nabo | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Nuez | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | sí | sí |
| Orejones de durazno | g | 50 | CAA: Frutas deshidratadas: 50 g | sí | sí |
| Orejones de pera | g | 50 | CAA: Frutas deshidratadas: 50 g | sí | sí |
| Palometa | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Palta | g | 50 | FDA: Palta (como ingrediente): 50 g | sí | sí |
| Pan | g | 50 | CAA: Panes envasados: 50 g | no | no |
| Papa | g | 200 | UBA: Papa mediana, 200 g | sí | sí |
| Pargo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pastrón | g | 40 | CAA: Embutidos y fiambres: 40 g | no | no |
| Patí | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pejerrey agua dulce | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pejerrey mar | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pepino | unidad | 150 | UBA: Pepino mediano, 150 g | sí | sí |
| Pera | unidad | 166 | FDA frutas: 1 pera mediana: 166 g | sí | sí |
| Perejil | g | 4 | FDA: Verduras para dar sabor (como el perejil): 4 g | sí | sí |
| Pescadilla | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pez Gallo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pez palo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Pistacho | g | 15 | CAA: Semillas oleaginosas: 15 g (1 cucharada) | sí | sí |
| Piñon de araucaria | g | 30 | FDA: Frutos secos y semillas: 30 g | sí | sí |
| Polen | g | 100 | sin fuente | sí | no |
| Pollo | g | 114 | USDA: Cortes de carne o ave, crudos: 114 g | no | no |
| Pomelo | unidad | 230 | UBA: Pomelo mediano, 230 g | sí | sí |
| Poroto | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Alubia | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Carioca | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Colorado | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Grand Berry | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Great Northern | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Negro | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Novy Bean | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Oval | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Pallares | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Poroto Small Red | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Puerro (bulbo, tallo y hojas) | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Queso | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | sí | no |
| Queso crema | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | sí | no |
| Quinua | g | 45 | CAA: Cereales integrales crudos: 45 g | sí | sí |
| Rabanito | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Radicheta | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Rana | g | 110 | FDA: Carne de caza, cruda (misma cantidad que pescados): 110 g | no | no |
| Remolacha | unidad | 80 | UBA: Remolacha mediana, 80 g | sí | sí |
| Repollito Bruselas | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Repollo blanco | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Ricota | g | 30 | CAA: Quesos (otros), untables y ricota: 30 g | sí | no |
| Rubio | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Salame | g | 40 | CAA: Embutidos y fiambres: 40 g | no | no |
| Salchicha tipo Viena | g | 50 | CAA: Chorizos y salchichas: 50 g | no | no |
| Salsifí | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Sandía | g | 280 | FDA frutas: 1/18 de sandía mediana: 280 g | sí | sí |
| Sardina fueguina | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Soja | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Soja FT11 | g | 60 | CAA: Leguminosas secas: 60 g | sí | sí |
| Surubí | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Sábalo | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Tapioca | g | 30 | CAA: Tapioca: 30 g (2 cucharadas) | sí | sí |
| Tararira | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Testolin | g | 110 | FDA: Pescados y mariscos, crudos: 110 g | no | no |
| Tomate | g | 150 | UBA: Tomate redondo mediano, 150 g | sí | sí |
| Trigo | g | 50 | CAA: Harinas de cereales: 50 g | sí | sí |
| Ubajay | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |
| Vacuno | g | 114 | USDA: Cortes de carne o ave, crudos: 114 g | no | no |
| Verdolaga | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Vizcacha | g | 110 | FDA: Carne de caza, cruda (misma cantidad que pescados): 110 g | no | no |
| Yema de huevo | unidad | 15 | UBA: Yema: 1 unidad, 15 g | sí | no |
| Yogur | g | 200 | CAA: Leche fluida, bebida láctea y yogur: 200 g o ml (1 vaso) | sí | no |
| Yuyo colorado | g | 85 | FDA: Verduras frescas: 85 g | sí | sí |
| Zanahoria | g | 100 | UBA: Zanahoria mediana, 100 g | sí | sí |
| Zapallito | unidad | 180 | UBA: Zapallito mediano, 180 g | sí | sí |
| Zapallo | g | 100 | UBA: Calabaza: 1 rodaja mediana, 100 g | sí | sí |
| Ñandapirí | g | 140 | FDA: Frutas frescas o congeladas: 140 g | sí | sí |

## Agua + proteínas + grasas + carbohidratos + cenizas no suman 100 g (se cargan tal cual) (7)

- Cereales Nº 19 Trigo, bizcochos "Bay Biscuit": suman 106.3 g
- Carnes Nº 557 Carne de vizcacha: suman 111.9 g
- Pescados Nº 209 Mejillón, fresco, crudo (capturado en primavera): suman 102.6 g
- Pescados Nº 211 Ancho, pasta: suman 93.8 g
- Frutas Nº 497 Guaraniná, Brumelia obtusifolia: suman 95.0 g
- ProdAz Nº 546 Dulce de Leche Light: suman 90.7 g
- ProdAz Nº 547 Dulce de leche repostero suelto: suman 46.8 g

## Kcal estimadas (Atwater 4/9/4; los nutrientes son los de la tabla) (46)

- Carnes Nº 258 Bola de lomo: 102 kcal, proteínas 19.9 g (de la referencia), grasas 2.5 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 259 Carré: 98 kcal, proteínas 19.9 g (de la referencia), grasas 2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 260 Cuadrada: 108 kcal, proteínas 19.9 g (de la referencia), grasas 3.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 261 Lomo: 98 kcal, proteínas 19.9 g (de la referencia), grasas 2.1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 262 Nalga: 98 kcal, proteínas 19.9 g (de la referencia), grasas 2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 263 Peceto: 120 kcal, proteínas 19.9 g (de la referencia), grasas 4.5 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cerdo, costilla flaca, cruda
- Carnes Nº 270 Bife: 91 kcal, proteínas 18.7 g (de la referencia), grasas 1.8 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 264 Bola de lomo: 95 kcal, proteínas 18.7 g (de la referencia), grasas 2.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 265 Cuadrada: 96 kcal, proteínas 18.7 g (de la referencia), grasas 2.3 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 266 Cuadril: 96 kcal, proteínas 18.7 g (de la referencia), grasas 2.3 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 267 Nalga: 94 kcal, proteínas 18.7 g (de la referencia), grasas 2.1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 268 Peceto: 95 kcal, proteínas 18.7 g (de la referencia), grasas 2.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 269 Total pata: 96 kcal, proteínas 18.7 g (de la referencia), grasas 2.3 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Cordero, carne de la paleta, crudo
- Carnes Nº 271 Pata sin piel: 100 kcal, proteínas 16.3 g (de la referencia), grasas 3.9 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Pollo, carne-pellejo-menudos, fresco, crudo
- Carnes Nº 272 Pechuga sin piel: 76 kcal, proteínas 16.3 g (de la referencia), grasas 1.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Pollo, carne-pellejo-menudos, fresco, crudo
- Carnes Nº 273 Piel sola: 476 kcal, proteínas 16.3 g (de la referencia), grasas 45.7 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Pollo, carne-pellejo-menudos, fresco, crudo
- Carnes Nº 274 Bife angosto: 102 kcal, proteínas 20 g (de la referencia), grasas 2.4 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 275 Bola de lomo: 103 kcal, proteínas 20 g (de la referencia), grasas 2.6 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 279 Cuadrada: 90 kcal, proteínas 20 g (de la referencia), grasas 1.1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 276 Cuadril, colita: 97 kcal, proteínas 20 g (de la referencia), grasas 1.9 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 277 Cuadril, corazón: 100 kcal, proteínas 20 g (de la referencia), grasas 2.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 278 Cuadril, tapa: 107 kcal, proteínas 20 g (de la referencia), grasas 3 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 280 Lomo: 114 kcal, proteínas 20 g (de la referencia), grasas 3.8 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 281 Marucha: 112 kcal, proteínas 20 g (de la referencia), grasas 3.6 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 282 Nalga: 89 kcal, proteínas 20 g (de la referencia), grasas 1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 283 Palomita: 121 kcal, proteínas 20 g (de la referencia), grasas 4.6 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 284 Peceto: 94 kcal, proteínas 20 g (de la referencia), grasas 1.6 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 285 Bife angosto: 109 kcal, proteínas 20 g (de la referencia), grasas 3.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 286 Bola de lomo: 108 kcal, proteínas 20 g (de la referencia), grasas 3.1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 290 Cuadrada: 91 kcal, proteínas 20 g (de la referencia), grasas 1.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 287 Cuadril, colita: 104 kcal, proteínas 20 g (de la referencia), grasas 2.7 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 288 Cuadril, corazón: 106 kcal, proteínas 20 g (de la referencia), grasas 2.9 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 289 Cuadril, tapa: 118 kcal, proteínas 20 g (de la referencia), grasas 4.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 291 Lomo: 127 kcal, proteínas 20 g (de la referencia), grasas 5.2 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 292 Marucha: 115 kcal, proteínas 20 g (de la referencia), grasas 3.9 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 293 Nalga: 90 kcal, proteínas 20 g (de la referencia), grasas 1.1 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 294 Palomita: 129 kcal, proteínas 20 g (de la referencia), grasas 5.4 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Carnes Nº 295 Peceto: 96 kcal, proteínas 20 g (de la referencia), grasas 1.8 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Vacuno, lomo, fresco, crudo
- Vegetales Nº 100 Radicheta, hoja, fresco, cruda: 23 kcal, proteínas 2.2 g (de la tabla), grasas 0.3 g (de la referencia), carbohidratos totales 2.9 g (de la referencia); referencia: Achicoria, hoja, fresca, cruda
- Vegetales Nº 114 Zanahoria, raiz, pelada, fresca: 52 kcal, proteínas 1.1 g (de la tabla), grasas 0 g (sin dato, 0), carbohidratos totales 12 g (de la tabla)
- Vegetales Nº 115 Zanahoria, raiz, pelada, hervida: 52 kcal, proteínas 1.1 g (de la referencia), grasas 0 g (sin dato, 0), carbohidratos totales 12 g (de la referencia); referencia: Zanahoria, raiz, pelada, fresca
- Pescados Nº 168 Boga, fresca, cruda (carne entre aleta dorsal y ventral): 109 kcal, proteínas 18.5 g (de la referencia), grasas 3.9 g (de la tabla), carbohidratos totales 0 g (sin dato, 0); referencia: Boga, fresca, cruda, músculo ventral
- Pescados Nº 178 Dorado, fresco, crudo (carne entre aleta ventral y dorsal)Salminus: 99 kcal, proteínas 18.8 g (de la referencia), grasas 2.6 g (de la tabla), carbohidratos totales 0.1 g (de la referencia); referencia: Dorado, fresco, crudo, carne
- Pescados Nº 188 Patí, fresco, crudo (carne entre dorsal y ventral): 105 kcal, proteínas 18.2 g (de la referencia), grasas 3.4 g (de la tabla), carbohidratos totales 0.3 g (de la referencia); referencia: Patí, fresco, crudo, carne
- Pescados Nº 198 Surubí, fresco, crudo, carne zona dorsal: 82 kcal, proteínas 18.2 g (de la referencia), grasas 0.9 g (de la tabla), carbohidratos totales 0.2 g (de la referencia); referencia: Surubí, fresco, crudo, carne
- Pescados Nº 197 Surubí, fresco, crudo, carne zona ventral: 89 kcal, proteínas 18.2 g (de la referencia), grasas 1.7 g (de la tabla), carbohidratos totales 0.2 g (de la referencia); referencia: Surubí, fresco, crudo, carne

## Nutrientes corregidos (el valor de la tabla no es posible; se usa el de otra fuente) (4)

- Leche Nº 338 Ricota de leche entera: Hierro 258.0 mg en la tabla, se carga 0.13 mg de USDA FoodData Central, SR Legacy, "Cheese, ricotta, whole milk" (FDC 170851, NDB 01036)
- Leche Nº 341 Yogur descremado: Hierro 93.0 mg en la tabla, se carga 0.09 mg de USDA FoodData Central, SR Legacy, "Yogurt, plain, skim milk" (FDC 170887)
- Leche Nº 341 Yogur descremado: Zinc 372.0 mg en la tabla, se carga 0.97 mg de USDA FoodData Central, SR Legacy, "Yogurt, plain, skim milk" (FDC 170887)
- ProdAz Nº 548 Dulce de leche para reposteria: Zinc 87.0 mg en la tabla, se carga 0.79 mg de USDA FoodData Central, SR Legacy, "Dulce de Leche"

## Variedades repetidas en la tabla (se cargan como "muestra 2") (3)

- Avena: grano, arrollada, cruda
- Pan: Trigo, pan francés
- Maiz: harina amarilla (polenta), cruda
