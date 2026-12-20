import { api } from '../api.js'
import { TIPOS_USUARIO } from '../config.js'
import { CAMPOS_USUARIO } from '../campos.js'
import { useSesion } from '../hooks.js'
import { calcularImc, numero } from '../formato.js'
import { Avatar, CrudTabla, EncabezadoPagina, Insignia, Vacio } from '../componentes_comunes.jsx'


// CRUD simple de Usuarios
export function Usuarios() {
  const { usuario, refrescarUsuario } = useSesion()
  return (
    <div className="pagina">
      <EncabezadoPagina icono="usuarios" titulo="Usuarios" subtitulo="Las cuentas registradas en Bizz Fitness." />
      <CrudTabla
        recurso={api.usuarios}
        nombre="usuario"
        campos={CAMPOS_USUARIO}
        alCambiar={refrescarUsuario}
        vacio={<Vacio icono="usuarios" titulo="Todavía no hay usuarios" />}
        columnas={[
          {
            titulo: 'Nombre',
            render: (fila) => (
              <span className="autor">
                <Avatar nombre={fila.nombre} />
                <strong>{fila.nombre}</strong>
                {usuario?.id === fila.id && <Insignia tono="info">Vos</Insignia>}
              </span>
            ),
          },
          { titulo: 'Email', campo: 'email' },
          { titulo: 'Tipo', render: (fila) => <Insignia tono={fila.tipo === TIPOS_USUARIO[1] ? 'marca' : 'neutro'}>{fila.tipo}</Insignia> },
          { titulo: 'Peso', alinear: 'derecha', render: (fila) => `${numero(fila.peso)} kg` },
          { titulo: 'Altura', alinear: 'derecha', render: (fila) => `${numero(fila.altura)} cm` },
          {
            titulo: 'IMC',
            alinear: 'derecha',
            render: (fila) => {
              const imc = calcularImc(fila.peso, fila.altura)
              return (
                <Insignia tono={imc.tono}>
                  {numero(imc.valor)} · {imc.etiqueta}
                </Insignia>
              )
            },
          },
        ]}
      />
    </div>
  )
}
