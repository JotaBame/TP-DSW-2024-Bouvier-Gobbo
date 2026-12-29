# Open Food Facts: informe de la carga

Se leyeron 65903 filas: 12785 productos distintos y 2751 filas que no son productos (texto de la página web que vino pegado en algunos archivos). Se cargan 3471 productos en 165 tipos de alimento, con 65 nutrientes.
Este archivo lo arma `backend/scripts/import-openfoodfacts.py`; no se edita a mano.

## Productos que no se cargan (9314)

| Motivo | Productos |
|---|---|
| El envase no trae las kcal (o nadie las cargó) | 9019 |
| Sin nombre en español ni en otro idioma con letras latinas | 86 |
| Porción de menos de 5 g o ml (pasarla a 100 agranda el redondeo del envase) | 55 |
| Alimento sólido medido en ml (dato mal cargado) | 40 |
| Valores por porción sin el tamaño de la porción | 33 |
| Las kcal no coinciden con proteínas, grasas y carbohidratos (casi siempre, porción o unidad mal cargada) | 31 |
| Más de 900 kcal cada 100 g | 8 |
| La porción de la tabla no coincide con la que dice el envase | 6 |
| Proteínas + grasas + carbohidratos suman más de 105 g cada 100 g | 5 |
| Proteínas, grasas o carbohidratos por encima de 100 g cada 100 g | 4 |
| No es un alimento | 2 |
| Repetidos dentro de un tipo | 25 |

## Tipos de alimento

"Ya existía" quiere decir que el tipo viene de ARGENFOODS o del catálogo demo y los productos se suman ahí.
Los tipos "(no apto vegetarianos)" o "(no apto veganos)" juntan los productos cuyos ingredientes no encajan con las marcas del tipo del mismo nombre (por ejemplo, yogures con gelatina o carmín).

| Tipo | Unidad | Productos | Vegetariano | Vegano | Ya existía |
|---|---|---|---|---|---|
| Aceite de coco | g | 6 | sí | sí |  |
| Aceite de girasol | g | 2 | sí | sí | sí |
| Aceite de girasol en ml | ml | 6 | sí | sí |  |
| Aceite de oliva | ml | 23 | sí | sí | sí |
| Aceite de oliva en g | g | 3 | sí | sí |  |
| Aceite mezcla | g | 2 | sí | sí | sí |
| Aceite mezcla en ml | ml | 6 | sí | sí |  |
| Aceituna negra | g | 5 | sí | sí |  |
| Aceituna verde | g | 10 | sí | sí | sí |
| Aceitunas | g | 6 | sí | sí |  |
| Agua | ml | 3 | sí | sí |  |
| Agua saborizada | ml | 12 | sí | sí |  |
| Alfajor | g | 123 | no | no |  |
| Arroz | g | 57 | sí | sí | sí |
| Arroz (no apto veganos) | g | 4 | sí | no |  |
| Arroz (no apto vegetarianos) | g | 3 | no | no |  |
| Arveja | g | 14 | sí | sí | sí |
| Atún | g | 32 | no | no |  |
| Avena | g | 28 | sí | sí | sí |
| Avena (no apto veganos) | g | 2 | sí | no |  |
| Azúcar | g | 6 | sí | sí |  |
| Barra de cereal | g | 48 | sí | no |  |
| Barra proteica | g | 41 | sí | no |  |
| Bebida | g | 29 | no | no |  |
| Bebida alcohólica | ml | 4 | no | no |  |
| Bebida energizante | ml | 11 | sí | sí |  |
| Bebida isotónica | ml | 9 | sí | sí |  |
| Bebida vegetal | ml | 15 | sí | sí |  |
| Bebida vegetal (no apto veganos) | g | 3 | sí | no |  |
| Bizcochos | g | 23 | no | no | sí |
| Budín y magdalenas | g | 26 | no | no |  |
| Caballa | g | 2 | no | no | sí |
| Cacao en polvo | g | 14 | sí | no |  |
| Café | g | 14 | sí | sí |  |
| Café (no apto veganos) | g | 3 | sí | no |  |
| Capuchino | g | 6 | sí | no |  |
| Caramelos y golosinas | g | 65 | no | no |  |
| Cereales de desayuno | g | 85 | sí | no |  |
| Cereales de desayuno (no apto vegetarianos) | g | 3 | no | no |  |
| Choclo | g | 13 | sí | sí |  |
| Chocolate | g | 144 | sí | no |  |
| Chocolate (no apto vegetarianos) | g | 1 | no | no |  |
| Chorizo y morcilla | g | 3 | no | no |  |
| Comidas preparadas | g | 16 | no | no |  |
| Crema de leche | g | 3 | sí | no |  |
| Crema de leche fluida | ml | 4 | sí | no |  |
| Dulce de batata | g | 3 | sí | sí | sí |
| Dulce de leche | g | 43 | sí | no | sí |
| Dulce de leche (no apto vegetarianos) | g | 1 | no | no |  |
| Dulce de membrillo | g | 2 | sí | sí |  |
| Edulcorante | ml | 18 | sí | sí |  |
| Fiambres | g | 16 | no | no |  |
| Fideos | g | 102 | sí | no | sí |
| Fideos (no apto vegetarianos) | g | 2 | no | no |  |
| Fideos instantáneos | g | 14 | no | no |  |
| Frutas desecadas | g | 6 | sí | sí |  |
| Frutas desecadas (no apto veganos) | g | 1 | sí | no |  |
| Frutas en almíbar | g | 14 | sí | sí |  |
| Frutos rojos | g | 20 | sí | sí |  |
| Frutos rojos (no apto veganos) | g | 2 | sí | no |  |
| Frutos rojos (no apto vegetarianos) | g | 2 | no | no |  |
| Frutos secos | g | 24 | sí | sí |  |
| Frutos secos (no apto veganos) | g | 1 | sí | no |  |
| Galletas de arroz | g | 28 | sí | sí |  |
| Galletas de arroz (no apto veganos) | g | 8 | sí | no |  |
| Galletitas | g | 268 | no | no | sí |
| Garbanzo | g | 9 | sí | sí | sí |
| Gaseosa | ml | 47 | sí | sí |  |
| Gaseosa (no apto veganos) | g | 1 | sí | no |  |
| Gelatina | g | 10 | no | no |  |
| Hamburguesas | g | 16 | no | no |  |
| Harina | g | 23 | sí | sí |  |
| Helado | g | 21 | no | no |  |
| Hongos | g | 4 | sí | sí |  |
| Huevo de gallina | g | 4 | sí | no | sí |
| Hummus | g | 7 | sí | sí |  |
| Jamón cocido | g | 26 | no | no | sí |
| Jamón crudo | g | 2 | no | no |  |
| Jugo | ml | 48 | sí | sí |  |
| Jugo en polvo | g | 3 | sí | sí |  |
| Jugo en polvo (no apto veganos) | g | 1 | sí | no |  |
| Leche | g | 24 | sí | no | sí |
| Leche (no apto vegetarianos) | g | 1 | no | no |  |
| Leche chocolatada | g | 3 | sí | no |  |
| Leche chocolatada fluida | ml | 3 | sí | no |  |
| Leche en polvo | g | 18 | sí | no | sí |
| Leche fluida | ml | 46 | sí | no |  |
| Leche fluida (no apto vegetarianos) | ml | 1 | no | no |  |
| Legumbres en conserva | g | 1 | sí | sí |  |
| Lenteja | g | 20 | sí | sí | sí |
| Lenteja (no apto vegetarianos) | g | 1 | no | no |  |
| Levadura | g | 4 | sí | sí |  |
| Levadura (no apto veganos) | g | 1 | sí | no |  |
| Manteca | g | 16 | sí | no | sí |
| Mantequilla de maní | g | 22 | sí | sí | sí |
| Mantequilla de maní (no apto veganos) | g | 1 | sí | no |  |
| Maní | g | 10 | sí | sí | sí |
| Maní (no apto veganos) | g | 2 | sí | no |  |
| Margarina | g | 1 | sí | no | sí |
| Mayonesa | g | 32 | sí | no | sí |
| Medallones vegetales | g | 24 | sí | no |  |
| Medallones vegetales (no apto vegetarianos) | g | 5 | no | no |  |
| Mermelada | g | 50 | sí | sí | sí |
| Mermelada (no apto vegetarianos) | g | 4 | no | no |  |
| Miel | g | 17 | sí | no |  |
| Milanesas | g | 20 | no | no |  |
| Mortadela | g | 3 | no | no | sí |
| Otros | g | 249 | no | no |  |
| Otros líquidos | ml | 23 | no | no |  |
| Pan | g | 115 | no | no | sí |
| Pan rallado | g | 7 | no | no |  |
| Papas congeladas | g | 5 | sí | sí |  |
| Pastas frescas y rellenas | g | 21 | no | no |  |
| Paté | g | 7 | no | no |  |
| Pescado | g | 11 | no | no |  |
| Pizza y prepizza | g | 10 | no | no |  |
| Polenta | g | 5 | sí | sí |  |
| Pollo | g | 8 | no | no | sí |
| Poroto | g | 22 | sí | sí | sí |
| Postre | g | 19 | no | no |  |
| Premezcla | g | 11 | no | no |  |
| Puré de frutas | g | 6 | sí | sí |  |
| Puré de papas | g | 3 | sí | no |  |
| Puré de papas (no apto vegetarianos) | g | 1 | no | no |  |
| Queso | g | 95 | sí | no | sí |
| Queso (no apto vegetarianos) | g | 8 | no | no |  |
| Queso crema | g | 33 | sí | no | sí |
| Queso crema (no apto vegetarianos) | g | 6 | no | no |  |
| Quinua | g | 3 | sí | sí | sí |
| Rebozados de pollo | g | 16 | no | no |  |
| Ricota | g | 4 | sí | no | sí |
| Sal | g | 2 | sí | sí |  |
| Salame | g | 4 | no | no | sí |
| Salchicha tipo Viena | g | 10 | no | no | sí |
| Salmón | g | 2 | no | no |  |
| Salsa de tomate | g | 7 | sí | sí |  |
| Salsas y aderezos | g | 55 | no | no |  |
| Salsas y aderezos líquidos | ml | 5 | no | no |  |
| Salvado | g | 8 | sí | sí |  |
| Salvado (no apto veganos) | g | 1 | sí | no |  |
| Sardinas | g | 8 | no | no |  |
| Seitán | g | 2 | sí | sí |  |
| Semillas | g | 26 | sí | sí |  |
| Semillas (no apto veganos) | g | 1 | sí | no |  |
| Snacks | g | 116 | sí | no |  |
| Snacks (no apto vegetarianos) | g | 13 | no | no |  |
| Soja | g | 3 | sí | sí | sí |
| Sopa | g | 12 | no | no |  |
| Suplemento proteico | g | 35 | sí | no |  |
| Suplemento proteico (no apto vegetarianos) | g | 2 | no | no |  |
| Tapas para empanadas y tartas | g | 12 | no | no |  |
| Tofu | g | 9 | sí | sí |  |
| Tomate | g | 23 | sí | sí | sí |
| Tortillas y wraps | g | 15 | no | no |  |
| Tostadas | g | 45 | no | no |  |
| Té e infusiones | g | 9 | sí | sí |  |
| Verduras congeladas | g | 11 | sí | sí |  |
| Verduras congeladas (no apto vegetarianos) | g | 2 | no | no |  |
| Verduras en conserva | g | 7 | sí | sí |  |
| Vinagre | ml | 11 | sí | sí |  |
| Yerba mate | g | 44 | sí | sí |  |
| Yogur | g | 116 | sí | no | sí |
| Yogur (no apto vegetarianos) | g | 95 | no | no |  |
| Yogur bebible | ml | 5 | sí | no |  |
| Yogur bebible (no apto vegetarianos) | ml | 2 | no | no |  |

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

## Repetidos dentro de un tipo (25)

- Alfajor: Trillizos alfajor (Suschen) (mismos valores, se carga una vez)
- Barra proteica: Protein Bar (ENA) (mismo nombre y marca con otros valores; queda el más completo)
- Cacao en polvo: Nesquik (Nestlé) (mismo nombre y marca con otros valores; queda el más completo)
- Cereales de desayuno: Granola PowerMAX (grano max) (mismos valores, se carga una vez)
- Chocolate: Chocolate con Leche (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de Leche (San Ignacio) (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Dulce de leche: Dulce de leche (mismo nombre y marca con otros valores; queda el más completo)
- Frutos rojos: Frambuesas Bañadas (Águila) (mismo nombre y marca con otros valores; queda el más completo)
- Leche: Leche (Carrefour) (mismo nombre y marca con otros valores; queda el más completo)
- Mantequilla de maní: Pasta de Maní Natural (Maní King) (mismo nombre y marca con otros valores; queda el más completo)
- Mayonesa: Mayonesa Equilibrio (Livian) (mismo nombre y marca con otros valores; queda el más completo)
- Miel: Miel (Cejamebel) (mismo nombre y marca con otros valores; queda el más completo)
- Otros: Almohaditas de Limon (Eatwell) (mismos valores, se carga una vez)
- Otros: Almohaditas de Frutillas (Eatwell) (mismos valores, se carga una vez)
- Otros: Amor (bagley) (mismo nombre y marca con otros valores; queda el más completo)
- Postre: Flan Casero Con Huevo (Flanchello) (mismo nombre y marca con otros valores; queda el más completo)
- Salsa de tomate: Salsa Pomarola (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Ketchup (Hellmann's) (mismo nombre y marca con otros valores; queda el más completo)
- Salsas y aderezos: Salsa Tipo Casera Pizza (Knorr) (mismo nombre y marca con otros valores; queda el más completo)
- Snacks: Nachos (Macritas) (mismo nombre y marca con otros valores; queda el más completo)
- Suplemento proteico: Whey Protein (Star Nutrition) (mismo nombre y marca con otros valores; queda el más completo)
- Tomate: Puré de tomate (Arcor) (mismo nombre y marca con otros valores; queda el más completo)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismos valores, se carga una vez)
- Tortillas y wraps: Rapiditas Clásicas (Bimbo) (mismo nombre y marca con otros valores; queda el más completo)
