import { api } from '../api.js'
import { LARGO_MAXIMO_NOMBRE, UNIDADES_MEDIDA_NUTRIENTE } from '../config.js'
import { abreviar } from '../formato.js'
import { CrudTabla, EncabezadoPagina, Insignia, Vacio } from '../componentes_comunes.jsx'

const CAMPOS_NUTRIENTE = [
  { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: Fibra' },
  { nombre: 'unidadMedida', etiqueta: 'Unidad de medida', tipo: 'select', requerido: true, opciones: UNIDADES_MEDIDA_NUTRIENTE, porDefecto: UNIDADES_MEDIDA_NUTRIENTE[0] },
]

// CRUD simple de Nutrientes (los que después se cargan en el valor nutricional de cada alimento)
export function Nutrientes() {
  return (
    <div className="pagina pagina-angosta">
      <EncabezadoPagina icono="nutriente" titulo="Nutrientes" subtitulo="Proteínas, vitaminas, minerales… lo que se mide en cada alimento." />
      <CrudTabla
        recurso={api.nutrientes}
        nombre="nutriente"
        campos={CAMPOS_NUTRIENTE}
        vacio={<Vacio icono="nutriente" titulo="Todavía no hay nutrientes" />}
        columnas={[
          { titulo: 'Nombre', render: (fila) => <strong>{fila.nombre}</strong> },
          {
            titulo: 'Unidad de medida',
            render: (fila) => (
              <Insignia>
                {fila.unidadMedida} ({abreviar(fila.unidadMedida)})
              </Insignia>
            ),
          },
        ]}
      />
    </div>
  )
}
