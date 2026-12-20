// Íconos dibujados con SVG (trazos de 24x24, estilo línea) para no sumar una librería.
// Para agregar uno: sumar su dibujo al objeto TRAZOS con el nombre que se va a usar.
const TRAZOS = {
  inicio: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  calculadora: <><rect x="5" y="2.5" width="14" height="19" rx="2" /><path d="M8 6.5h8" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" /></>,
  alimento: <><path d="M12 7c-1.5-1.6-4.5-2-6.3-.2C3.4 9 4.2 14 6.5 17.5 8 19.8 9.8 21.3 12 20c2.2 1.3 4-.2 5.5-2.5C19.8 14 20.6 9 18.3 6.8 16.5 5 13.5 5.4 12 7Z" /><path d="M12 7c0-2 1-3.5 3-4.5" /></>,
  receta: <><path d="M6 13.5A4 4 0 1 1 8 6a4.5 4.5 0 0 1 8 0 4 4 0 1 1 2 7.5" /><path d="M6 13.5V20h12v-6.5" /><path d="M6 17h12" /></>,
  objetivo: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  membresia: <><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5Z" /></>,
  nutriente: <><path d="M9 3h6" /><path d="M10 3v6.5L4.6 18.2A1.8 1.8 0 0 0 6.1 21h11.8a1.8 1.8 0 0 0 1.5-2.8L14 9.5V3" /><path d="M7.5 15h9" /></>,
  usuarios: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" /><path d="M18.5 14.5a6.5 6.5 0 0 1 3 5.5" /></>,
  usuario: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  buscar: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  mas: <><path d="M12 5v14M5 12h14" /></>,
  menos: <><path d="M5 12h14" /></>,
  editar: <><path d="M4 20h4L19 9l-4-4L4 16Z" /><path d="m13.5 6.5 4 4" /></>,
  borrar: <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></>,
  cerrar: <><path d="M6 6l12 12M18 6 6 18" /></>,
  check: <><path d="m5 12.5 4.5 4.5L19 7" /></>,
  alerta: <><path d="M12 3 2 20h20Z" /><path d="M12 10v4.5M12 17.5h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5h.01" /></>,
  volver: <><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></>,
  fuego: <><path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.1 2.1-5 3.6-6.8.9 1.5 1.9 2.3 2.9 2.4C11.3 7 12.6 4.6 15 3c.3 3.1 4 5.5 4 10.9C19 18 15.9 21 12 21Z" /></>,
  calendario: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  entrar: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M3 12h11" /><path d="m10 8 4 4-4 4" /></>,
  salir: <><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M21 12H10" /><path d="m17 8 4 4-4 4" /></>,
  bajar: <><path d="m3 7 6.5 6.5 4-4L21 17" /><path d="M15 17h6v-6" /></>,
  mantener: <><path d="M3 12h18" /><path d="m17 8 4 4-4 4" /><path d="M7 8 3 12l4 4" /></>,
  subir: <><path d="m3 17 6.5-6.5 4 4L21 7" /><path d="M15 7h6v6" /></>,
  balanza: <><path d="M12 4v16M7 20h10" /><path d="M4 8h16" /><path d="m6 8-3 6a3 3 0 0 0 6 0Z" /><path d="m18 8-3 6a3 3 0 0 0 6 0Z" /></>,
  filtro: <><path d="M3 5h18l-7 8.5V19l-4 2v-7.5Z" /></>,
  diario: <><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6Z" /><path d="M6 3v18M4 7h4M4 12h4M4 17h4" /><path d="M11 8h5M11 12h5" /></>,
  anterior: <><path d="m15 5-7 7 7 7" /></>,
  siguiente: <><path d="m9 5 7 7-7 7" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>,
  plato: <><circle cx="12" cy="13" r="7" /><circle cx="12" cy="13" r="3.5" /><path d="M3 3v5a2 2 0 0 0 2 2M5 3v18M21 3c-1.5 1-2 3-2 5s1 2 2 2V3Zm0 7v11" /></>,
  taza: <><path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z" /><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16.5" /><path d="M8 3c-.8 1 .8 2 0 3M12 3c-.8 1 .8 2 0 3" /></>,
  luna: <><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z" /></>,
  tarjeta: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6.5 15h4" /></>,
}

export function Icono({ nombre, tamano = 18, className = '' }) {
  return (
    <svg
      className={`icono ${className}`}
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRAZOS[nombre]}
    </svg>
  )
}
