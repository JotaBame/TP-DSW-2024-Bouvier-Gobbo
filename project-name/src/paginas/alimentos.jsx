import { useState } from 'react'
import { api } from '../api.js'
import { CALORIAS_MAXIMAS_FILTRO, CANTIDAD_BASE_NUTRICIONAL, DEMORA_FILTROS_MS, NUTRIENTES_EN_TARJETA } from '../config.js'
import { navegar, useDemorado, usePedido } from '../hooks.js'
import { abreviar, kcal, numero } from '../formato.js'
import { Boton, Campo, ContenidoPedido, EncabezadoPagina, ImagenAlimento, Insignia, Tarjeta, Vacio } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'

const FILTROS_VACIOS = { nombre: '', marca: '', caloriasMin: '', caloriasMax: '', idNutriente: '', nutrienteMin: '' }

// Listado de alimentos filtrado por nombre, marca y valor nutricional cada 100 g => detalle
export function Alimentos() {
  const [filtros, setFiltros] = useState(FILTROS_VACIOS)
  const filtrosDemorados = useDemorado(filtros, DEMORA_FILTROS_MS)
  const alimentos = usePedido(() => api.alimentos.listar(filtrosDemorados), JSON.stringify(filtrosDemorados))
  const nutrientes = usePedido(() => api.nutrientes.listar())

  const cambiar = (evento) => setFiltros((actuales) => ({ ...actuales, [evento.target.name]: evento.target.value }))
  const hayFiltros = Object.values(filtros).some((valor) => valor !== '')

  return (
    <div className="pagina">
      <EncabezadoPagina
        icono="alimento"
        titulo="Alimentos"
        subtitulo={`Valor nutricional cada ${CANTIDAD_BASE_NUTRICIONAL} g o ml, diferenciado por marca.`}
        acciones={
          <Boton icono="mas" onClick={() => navegar('/alimentos/nuevo')}>
            Registrar alimento
          </Boton>
        }
      />

      <Tarjeta className="panel-filtros">
        <div className="panel-filtros-titulo">
          <Icono nombre="filtro" /> Filtros
          {hayFiltros && (
            <button className="enlace" onClick={() => setFiltros(FILTROS_VACIOS)}>
              Limpiar
            </button>
          )}
        </div>
        <div className="filtros-grilla">
          <Campo etiqueta="Nombre">
            <input name="nombre" type="search" placeholder="Ej: yogurt" value={filtros.nombre} onChange={cambiar} />
          </Campo>
          <Campo etiqueta="Marca">
            <input name="marca" type="search" placeholder="Ej: Sancor" value={filtros.marca} onChange={cambiar} />
          </Campo>
          <Campo etiqueta="Calorías desde" sufijo="kcal">
            <input name="caloriasMin" type="number" min="0" max={CALORIAS_MAXIMAS_FILTRO} value={filtros.caloriasMin} onChange={cambiar} />
          </Campo>
          <Campo etiqueta="Calorías hasta" sufijo="kcal">
            <input name="caloriasMax" type="number" min="0" max={CALORIAS_MAXIMAS_FILTRO} value={filtros.caloriasMax} onChange={cambiar} />
          </Campo>
          <Campo etiqueta="Con el nutriente">
            <select name="idNutriente" value={filtros.idNutriente} onChange={cambiar}>
              <option value="">Cualquiera</option>
              {(nutrientes.datos ?? []).map((nutriente) => (
                <option key={nutriente.id} value={nutriente.id}>
                  {nutriente.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Cantidad mínima" sufijo={abreviar(nutrientes.datos?.find((n) => String(n.id) === filtros.idNutriente)?.unidadMedida ?? '')}>
            <input name="nutrienteMin" type="number" min="0" disabled={!filtros.idNutriente} value={filtros.nutrienteMin} onChange={cambiar} />
          </Campo>
        </div>
      </Tarjeta>

      <div className={alimentos.cargando ? 'actualizando' : ''}>
        <ContenidoPedido
          pedido={alimentos}
          vacio={
            <Vacio
              icono="alimento"
              titulo={hayFiltros ? 'Ningún alimento coincide con los filtros' : 'Todavía no hay alimentos'}
              texto={hayFiltros ? 'Probá con otros valores.' : 'Registrá el primero con su valor nutricional.'}
            />
          }
        >
          {(lista) => (
            <div className="grilla-tarjetas">
              {lista.map((alimento) => (
                <TarjetaAlimento key={alimento.id} alimento={alimento} />
              ))}
            </div>
          )}
        </ContenidoPedido>
      </div>
    </div>
  )
}

function TarjetaAlimento({ alimento }) {
  return (
    <a href={`#/alimentos/${alimento.id}`} className="tarjeta tarjeta-enlace tarjeta-alimento">
      <ImagenAlimento alimento={alimento} />
      <div className="tarjeta-alimento-cuerpo">
        <div className="tarjeta-alimento-titulo">
          <strong>{alimento.nombre}</strong>
          <span className="texto-suave">{alimento.marca}</span>
        </div>
        <div className="tarjeta-alimento-kcal">
          <Icono nombre="fuego" tamano={16} />
          <strong>{kcal(alimento.calorias)}</strong>
          <span className="texto-suave">
            / {CANTIDAD_BASE_NUTRICIONAL} {abreviar(alimento.unidadMedida)}
          </span>
        </div>
        <div className="fila-insignias">
          {alimento.nutrientes.slice(0, NUTRIENTES_EN_TARJETA).map((nutriente) => (
            <Insignia key={nutriente.id}>
              {nutriente.nombre} {numero(nutriente.cantidad)} {abreviar(nutriente.unidadMedida)}
            </Insignia>
          ))}
          {alimento.nutrientes.length === 0 && <span className="texto-suave chico">Sin valores nutricionales cargados</span>}
        </div>
      </div>
    </a>
  )
}

// selector de alimento reutilizado por la calculadora y las recetas; muestra la marca para distinguir alimentos iguales
export function SelectorAlimento({ alimentos, valor, onCambio, excluir = [] }) {
  return (
    <select className="selector-alimento" aria-label="Alimento" value={valor} onChange={(evento) => onCambio(evento.target.value)}>
      <option value="" disabled>
        Elegí un alimento
      </option>
      {alimentos
        .filter((alimento) => !excluir.includes(alimento.id) || String(alimento.id) === String(valor))
        .map((alimento) => (
          <option key={alimento.id} value={alimento.id}>
            {alimento.nombre} · {alimento.marca} ({kcal(alimento.calorias)})
          </option>
        ))}
    </select>
  )
}
