//valores numéricos del sistema agrupados en un solo lugar para poder ajustarlos fácilmente

//puerto donde escucha la API; los hostings indican el suyo en la variable de entorno PORT
export const PUERTO = Number(process.env.PORT ?? 3000);

//carpeta del frontend ya compilado (pnpm build:produccion), relativa a la raíz del proyecto;
//si existe, la API también sirve el sitio y todo corre en un solo proceso
export const CARPETA_FRONTEND = "project-name/dist";

//los valores nutricionales (calorías y nutrientes) se cargan cada esta cantidad de unidades del alimento (100 g o 100 ml)
export const CANTIDAD_BASE_NUTRICIONAL = 100;

//cantidad de decimales con la que se devuelven las calorías calculadas
export const DECIMALES_CALORIAS = 1;

//duración de una suscripción, contada desde su fecha de inicio
export const DURACION_SUSCRIPCION_DIAS = 30;

//tipos de objetivo de dieta que puede elegir un usuario
export const TIPOS_OBJETIVO = ["Bajar de peso", "Mantener peso", "Aumentar masa muscular"];

//momentos del día en los que se puede anotar lo que se comió en el diario de consumo
export const MOMENTOS_DEL_DIA = ["Desayuno", "Almuerzo", "Merienda", "Cena", "Colación"];

//meta diaria estimada cuando el objetivo no tiene una propia: peso (kg) x KCAL_POR_KG_MANTENIMIENTO + el ajuste de su tipo
//es una referencia general (no reemplaza a un profesional): por eso el objetivo puede tener su propia meta en caloriasDiarias
export const KCAL_POR_KG_MANTENIMIENTO = 30;
export const AJUSTE_CALORIAS_POR_TIPO: Record<string, number> = {
    "Bajar de peso": -500,
    "Mantener peso": 0,
    "Aumentar masa muscular": 300,
};

//días que devuelve el historial del diario si no se indica otra cantidad, y el máximo que se puede pedir
export const DIAS_HISTORIAL_CONSUMO = 7;
export const DIAS_MAXIMOS_HISTORIAL = 366;
