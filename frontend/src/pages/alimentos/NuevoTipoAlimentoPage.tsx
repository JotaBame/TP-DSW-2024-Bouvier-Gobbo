// Alta de un tipo de alimento (solo admins). Después se le cargan las variedades en su pantalla.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { tiposAlimentoServicio } from '../../api/servicios';
import { mensajeDeError } from '../../hooks/useCarga';
import { FormTipoAlimento } from '../../components/alimentos/FormTipoAlimento';
import { useAvisos } from '../../components/ui/Avisos';
import { EncabezadoPagina, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import type { DatosTipoAlimento } from '../../models';

export function NuevoTipoAlimentoPage() {
  const navegar = useNavigate();
  const avisar = useAvisos();
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function guardar(datos: DatosTipoAlimento) {
    setGuardando(true);
    setErrores({});
    try {
      const tipo = await tiposAlimentoServicio.crear(datos);
      avisar('exito', 'Alimento creado. Ahora cargale sus variedades.');
      navegar(`/alimentos/${tipo.id}`);
    } catch (e) {
      setErrores(erroresPorCampo(e));
      avisar('error', mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Nuevo alimento" descripcion="Primero el alimento (por ejemplo, Banana). Las variedades se cargan después, en su pantalla." />
      <Tarjeta className="p-5">
        <FormTipoAlimento guardando={guardando} errores={errores} textoGuardar="Crear alimento" onGuardar={guardar} onCancelar={() => navegar('/alimentos')} />
      </Tarjeta>
    </>
  );
}
