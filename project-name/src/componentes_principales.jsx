import { useState } from 'react';
import './componentes.css';
import { Icono } from './iconos.jsx';

function Margen(){
    return (
        <div >    
                <img className='logo' src="/favicon.ico" alt="Logo de BizzFit" />
                <button className='boton'style={{position: 'absolute', right: '10px', top: '10px'}}>Inicie Sesion</button>
        </div>
    );
}

function Banner(){
    return(
    <div>
        <div className='banner'>
            <h1 >Acá va estar el banner con las recetas mayor reankeadas</h1>
        </div>
    </div>
    );
}

// onBuscar recibe el texto escrito; el placeholder y el texto del botón se pueden cambiar por props
function BarraBusqueda({ onBuscar, placeholder = 'Buscar recetas', valorInicial = '' }){
    const [texto, setTexto] = useState(valorInicial);

    const buscar = (evento) => {
        evento.preventDefault();
        onBuscar?.(texto.trim());
    };

    return (
        <form className='contenedor' onSubmit={buscar} role="search">
            <div className='barra-busqueda'>
                <Icono nombre="buscar" tamano={22} className="barra-busqueda-icono" />
                <input className="searchBox" id="busca" type="search" placeholder={placeholder} value={texto} onChange={(evento) => setTexto(evento.target.value)} />
                <button className='boton boton-primario' type="submit">Buscar</button>
            </div>
        </form>
    );
}



export {BarraBusqueda,Margen,Banner};
