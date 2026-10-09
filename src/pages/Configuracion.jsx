import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { sileo, Toaster } from 'sileo';

const INPUT = 'w-full py-3 pl-11 pr-4 bg-[var(--color-fondo-app)] border-2 border-[var(--border-color)] focus:bg-[var(--color-header)] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl text-[var(--texto-principal)] font-bold outline-none transition-all placeholder:font-medium placeholder:text-[var(--texto-secundario)]/60';
const FOCO = 'outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20';

/* ---------- Control segmentado: reemplaza los desplegables del modal ---------- */
const Segmentado = ({ etiqueta, opciones, valor, onChange }) => (
    <div
        role="radiogroup"
        aria-label={etiqueta}
        className="grid gap-1 p-1 rounded-xl bg-[var(--color-fondo-app)] border-2 border-[var(--border-color)] h-[52px]"
        style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}
    >
        {opciones.map(op => {
            const activo = valor === op.valor;
            return (
                <button
                    key={op.valor}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => onChange(op.valor)}
                    className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${FOCO} ${
                        activo
                            ? `bg-[var(--color-header)] shadow-sm ring-1 ${op.activo || 'ring-blue-500/40 text-blue-600'}`
                            : 'text-[var(--texto-secundario)] hover:text-[var(--texto-principal)]'
                    }`}
                >
                    {op.icono && <i className={op.icono}></i>}
                    {op.etiqueta}
                </button>
            );
        })}
    </div>
);

const Campo = ({ id, etiqueta, opcional = false, className = '', children }) => (
    <div className={className}>
        <label htmlFor={id} className="block mb-1.5 text-sm font-bold text-[var(--texto-principal)]">
            {etiqueta} {opcional && <span className="text-[var(--texto-secundario)] font-medium">(opcional)</span>}
        </label>
        {children}
    </div>
);

const OPCIONES_ESTADO = [
    { valor: 'true', etiqueta: 'Activo', icono: 'fa-solid fa-circle-check', activo: 'ring-emerald-500/40 text-emerald-600' },
    { valor: 'false', etiqueta: 'Inactivo', icono: 'fa-solid fa-circle-xmark', activo: 'ring-red-500/40 text-red-600' }
];

const OPCIONES_TIPO = [
    { valor: 'BANCO', etiqueta: 'Banco', icono: 'fa-solid fa-building-columns', activo: 'ring-blue-500/40 text-blue-600' },
    { valor: 'BILLETERA', etiqueta: 'Billetera', icono: 'fa-solid fa-wallet', activo: 'ring-purple-500/40 text-purple-600' },
    { valor: 'OTRO', etiqueta: 'Otro', icono: 'fa-solid fa-money-bill-wave', activo: 'ring-emerald-500/40 text-emerald-600' }
];

const Configuracion = () => {
    const { usuario } = useContext(AuthContext);
    
    const [tabActiva, setTabActiva] = useState('categorias'); 
    const [datos, setDatos] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const [modalVisible, setModalVisible] = useState(false);
    const [modoEdicion, setModoEdicion] = useState(false);
    const [animacionModal, setAnimacionModal] = useState(''); 
    
    const [formId, setFormId] = useState('');
    const [formNombre, setFormNombre] = useState('');
    const [formActivo, setFormActivo] = useState('true');
    const [formTipo, setFormTipo] = useState('BANCO');
    
    const esAdmin = String(usuario?.rol || '').toUpperCase() === 'ADMINISTRADOR';

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            if (!esAdmin) return;
            setCargando(true);
            try {
                const endpoint = tabActiva === 'categorias' ? '/maestros/categorias' : '/maestros/entidades';
                const res = await api.get(endpoint);
                if (isMounted) setDatos(res.data);
            } catch (error) {
                console.error(error);
                if (isMounted) sileo.error({ title: 'Error', description: 'No se pudieron cargar los datos' });
            } finally {
                if (isMounted) setCargando(false);
            }
        };

        fetchData();
        return () => { isMounted = false; };
    }, [tabActiva, esAdmin, refreshTrigger]);

    const cargarDatos = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    const abrirModalNuevo = () => {
        setModoEdicion(false);
        setFormId('');
        setFormNombre('');
        setFormActivo('true');
        setFormTipo('BANCO');
        setAnimacionModal('mostrar');
        setModalVisible(true);
    };

    const abrirModalEditar = (item) => {
        setModoEdicion(true);
        if (tabActiva === 'categorias') {
            setFormId(item.categoriaID || item.CategoriaID);
            setFormNombre(item.nombre || item.Nombre);
            const activo = item.activo === true || item.Activo === true || String(item.activo) === 'true';
            setFormActivo(activo ? 'true' : 'false');
        } else {
            setFormId(item.entidadID || item.EntidadID);
            setFormNombre(item.nombre || item.Nombre);
            setFormTipo(item.tipo || item.Tipo || 'BANCO');
            const activo = item.activo === true || item.Activo === true || String(item.activo) === 'true';
            setFormActivo(activo ? 'true' : 'false');
        }
        setAnimacionModal('mostrar');
        setModalVisible(true);
    };

    const cerrarModal = () => {
        setAnimacionModal('saliendo');
        setTimeout(() => {
            setModalVisible(false);
            setAnimacionModal('');
        }, 300);
    };

    const handleGuardar = async (e) => {
        e.preventDefault();
        
        const payload = {
            nombre: formNombre,
            activo: formActivo === 'true'
        };

        if (tabActiva === 'entidades') {
            payload.tipo = formTipo;
        }

        try {
            const endpoint = tabActiva === 'categorias' ? '/maestros/categorias' : '/maestros/entidades';
            
            if (modoEdicion) {
                await api.put(`${endpoint}/${formId}`, payload);
                sileo.success({ title: 'Actualizado', description: 'Registro actualizado correctamente' });
            } else {
                await api.post(endpoint, payload);
                sileo.success({ title: 'Creado', description: 'Nuevo registro guardado' });
            }
            
            cerrarModal();
            cargarDatos(); 
        } catch (error) {
            console.error(error);
            sileo.error({ title: 'Error', description: 'No se pudo guardar el registro' });
        }
    };

    if (!esAdmin) {
        return (
            <section className="animate-fade-in w-full max-w-full">
                <div className="text-center py-16 px-4">
                    <i className="fa-solid fa-lock text-6xl text-red-500 mb-4"></i>
                    <h2 className="text-2xl font-bold text-[var(--texto-principal)]">Acceso Denegado</h2>
                    <p className="text-[var(--texto-secundario)] mt-2">Esta sección es exclusiva para Administradores.</p>
                </div>
            </section>
        );
    }

    return (
        <>
            <Toaster 
                position="top-center" 
                offset={0}
                options={{
                    fill: "#171717",
                    duration: 2500,
                    styles: {
                        title: "text-white!",
                        description: "text-white/90!"
                    }
                }}
            />

            <section className="animate-fade-in w-full max-w-full pb-8 pt-4 flex flex-col gap-4">
                
                {/* ================= BARRA SUPERIOR Y TABS ================= */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black text-[var(--texto-principal)] tracking-tight flex items-center gap-3">
                            <i className="fa-solid fa-gear"></i>
                            Configuración del Sistema
                        </h2>
                        <p className="text-sm text-[var(--texto-secundario)] font-medium mt-1">
                            Gestiona Categorías y Entidades Financieras.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div role="tablist" aria-label="Tipos de Maestros" className="inline-flex p-1 rounded-xl bg-[var(--color-header)] border border-[var(--border-color)]">
                            {[
                                { id: 'categorias', etiqueta: 'Categorías', icono: 'fa-solid fa-box' },
                                { id: 'entidades', etiqueta: 'Bancos/Billeteras', icono: 'fa-solid fa-building-columns' }
                            ].map(t => {
                                const activo = tabActiva === t.id;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={activo}
                                        onClick={() => setTabActiva(t.id)}
                                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 ${FOCO} ${
                                            activo
                                                ? 'bg-[var(--color-fondo-app)] text-[var(--texto-principal)] border border-[var(--border-color)] shadow-sm'
                                                : 'text-[var(--texto-secundario)] border border-transparent hover:text-[var(--texto-principal)]'
                                        }`}
                                    >
                                        <i className={t.icono}></i> {t.etiqueta}
                                    </button>
                                );
                            })}
                        </div>

                        <button 
                            type="button"
                            className={`bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg transition-all px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 group ${FOCO}`} 
                            onClick={abrirModalNuevo}
                        >
                            <i className="fa-solid fa-plus transition-transform duration-300 group-hover:rotate-90"></i> 
                            Nuevo Registro
                        </button>
                    </div>
                </div>

                {/* ================= TABLA DE REGISTROS ================= */}
                <div className="bg-[var(--color-header)] rounded-3xl shadow-sm border border-[var(--border-color)] overflow-hidden transition-colors duration-300 mt-2">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] bg-[var(--color-fondo-app)]">
                                    <th className="py-4 px-6 text-xs font-bold text-[var(--texto-secundario)] uppercase tracking-wider w-16">ID</th>
                                    <th className="py-4 px-6 text-xs font-bold text-[var(--texto-secundario)] uppercase tracking-wider">Nombre</th>
                                    {tabActiva === 'entidades' && <th className="py-4 px-6 text-xs font-bold text-[var(--texto-secundario)] uppercase tracking-wider">Tipo</th>}
                                    <th className="py-4 px-6 text-xs font-bold text-[var(--texto-secundario)] uppercase tracking-wider">Estado</th>
                                    <th className="py-4 px-6 text-xs font-bold text-[var(--texto-secundario)] uppercase tracking-wider text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] transition-colors duration-300">
                                {cargando ? (
                                    <tr>
                                        <td colSpan={tabActiva === 'entidades' ? "5" : "4"} className="text-center py-16">
                                            <div className="flex flex-col items-center justify-center gap-3 text-[var(--texto-secundario)]">
                                                <i className="fa-solid fa-circle-notch fa-spin text-3xl text-blue-500"></i>
                                                <span className="font-semibold text-sm tracking-wide">Cargando registros...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : datos.length === 0 ? (
                                    <tr>
                                        <td colSpan={tabActiva === 'entidades' ? "5" : "4"} className="text-center py-16">
                                            <div className="flex flex-col items-center justify-center gap-3 text-[var(--texto-secundario)]">
                                                <div className="w-16 h-16 rounded-full bg-[var(--color-fondo-app)] flex items-center justify-center mb-2 transition-colors duration-300">
                                                    <i className="fa-solid fa-folder-open text-2xl"></i>
                                                </div>
                                                <span className="font-bold">No hay registros disponibles</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    datos.map((item, idx) => {
                                        const id = tabActiva === 'categorias' ? (item.categoriaID || item.CategoriaID) : (item.entidadID || item.EntidadID);
                                        const nombre = item.nombre || item.Nombre;
                                        const activo = item.activo === true || item.Activo === true || String(item.activo) === 'true';
                                        
                                        return (
                                            <tr key={id || idx} className={`transition-colors duration-200 hover:bg-[var(--color-fondo-app)] group ${!activo ? 'opacity-60' : ''}`}>
                                                <td className="py-4 px-6 text-[var(--texto-secundario)] font-semibold tabular-nums">#{id}</td>
                                                <td className="py-4 px-6 font-bold text-[var(--texto-principal)] transition-colors duration-300">{nombre}</td>
                                                {tabActiva === 'entidades' && (
                                                    <td className="py-4 px-6 text-[var(--texto-secundario)] font-semibold transition-colors duration-300">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-fondo-app)] border border-[var(--border-color)] text-xs">
                                                            {item.tipo || item.Tipo}
                                                        </span>
                                                    </td>
                                                )}
                                                <td className="py-4 px-6">
                                                    {activo ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-bold whitespace-nowrap">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> ACTIVO
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 text-xs font-bold whitespace-nowrap">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> INACTIVO
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex justify-end">
                                                        <button 
                                                            className={`w-9 h-9 rounded-xl bg-[var(--color-header)] border border-[var(--border-color)] text-[var(--texto-principal)] hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/40 transition-colors flex items-center justify-center ${FOCO}`} 
                                                            onClick={() => abrirModalEditar(item)}
                                                            title="Editar Registro"
                                                        >
                                                            <i className="fa-solid fa-pen text-xs"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* ================= MODAL ================= */}
            {modalVisible && (
                <div 
                    className={`fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm transition-opacity duration-300 ${animacionModal === 'mostrar' ? 'opacity-100' : 'opacity-0'}`}
                    onMouseDown={(e) => { if (e.target === e.currentTarget) cerrarModal(); }}
                >
                    <div 
                        role="dialog"
                        aria-modal="true"
                        className={`bg-[var(--color-header)] w-full max-w-xl rounded-[2rem] shadow-2xl flex flex-col max-h-[95vh] border border-[var(--border-color)] transform transition-all duration-300 ${animacionModal === 'mostrar' ? 'scale-100 translate-y-0' : 'scale-95 translate-y-8'}`}
                    >
                        
                        <div className="flex items-center gap-4 p-6 pb-5 border-b border-[var(--border-color)]">
                            <div className="w-12 h-12 bg-blue-500/10 rounded-2xl grid place-items-center text-blue-600 shrink-0">
                                <i className={`fa-solid ${modoEdicion ? 'fa-pen-to-square' : 'fa-plus'} text-xl`}></i>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h2 className="text-xl font-black text-[var(--texto-principal)] tracking-tight m-0">
                                    {modoEdicion ? 'Editar Registro' : 'Nuevo Registro'}
                                </h2>
                                <p className="text-[var(--texto-secundario)] font-medium text-sm mt-0.5">
                                    {tabActiva === 'categorias' ? 'Configuración de Categoría' : 'Configuración de Entidad Bancaria'}
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                className={`text-[var(--texto-secundario)] hover:text-[var(--texto-principal)] hover:rotate-90 transition-all duration-300 text-2xl leading-none w-9 h-9 rounded-full bg-[var(--color-fondo-app)] flex items-center justify-center shrink-0 ${FOCO}`}
                                onClick={cerrarModal}
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleGuardar} className="flex flex-col min-h-0">
                            <div className="p-6 overflow-y-auto custom-scrollbar flex flex-col gap-4">

                                <Campo id="c-nombre" etiqueta="Nombre del Registro">
                                    <div className="relative flex items-center">
                                        <i className="fa-solid fa-tag absolute left-4 text-[var(--texto-secundario)]"></i>
                                        <input 
                                            id="c-nombre"
                                            type="text" 
                                            className={INPUT}
                                            value={formNombre} 
                                            onChange={(e) => setFormNombre(e.target.value)} 
                                            required 
                                            placeholder={tabActiva === 'categorias' ? "Ej: Abarrotes" : "Ej: Banco de la Nación"}
                                        />
                                    </div>
                                </Campo>

                                {tabActiva === 'entidades' && (
                                    <Campo id="c-tipo" etiqueta="Tipo de Entidad">
                                        <Segmentado etiqueta="Tipo de Entidad" opciones={OPCIONES_TIPO} valor={formTipo} onChange={setFormTipo} />
                                    </Campo>
                                )}

                                {modoEdicion && (
                                    <Campo id="c-estado" etiqueta="Estado del Registro">
                                        {/* AQUI ESTA LA CORRECCIÓN: valor={formActivo} y onChange={setFormActivo} */}
                                        <Segmentado etiqueta="Estado" opciones={OPCIONES_ESTADO} valor={formActivo} onChange={setFormActivo} />
                                    </Campo>
                                )}

                            </div>

                            <div className="flex flex-col-reverse sm:flex-row gap-3 p-6 pt-4 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    className={`sm:flex-1 bg-[var(--color-header)] border-2 border-[var(--border-color)] hover:bg-[var(--color-fondo-app)] text-[var(--texto-principal)] rounded-2xl py-3.5 font-bold transition-all text-sm ${FOCO}`}
                                    onClick={cerrarModal}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="sm:flex-[2] bg-red-600 hover:bg-red-700 text-white rounded-2xl py-3.5 font-bold shadow-md hover:shadow-lg transition-all text-sm outline-none focus-visible:ring-4 focus-visible:ring-red-500/30"
                                >
                                    <i className="fa-solid fa-floppy-disk mr-2"></i> Guardar Cambios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default Configuracion;