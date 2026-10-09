import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import Swal from 'sweetalert2';
import { sileo, Toaster } from 'sileo';

const INPUT = 'w-full py-3 pl-11 pr-4 bg-[var(--color-fondo-app)] border-2 border-[var(--border-color)] focus:bg-[var(--color-header)] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl text-[var(--texto-principal)] font-bold outline-none transition-all placeholder:font-medium placeholder:text-[var(--texto-secundario)]/60';
const FOCO = 'outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20';

/* ---------- Control segmentado: reemplaza los desplegables del modal (no se cortan nunca) ---------- */
const Segmentado = ({ etiqueta, opciones, valor, onChange }) => (
    <div
        role="radiogroup"
        aria-label={etiqueta}
        className="grid gap-1 p-1 rounded-xl bg-[var(--color-fondo-app)] border-2 border-[var(--border-color)]"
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
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${FOCO} ${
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

const OPCIONES_ROL = [
    { valor: 'CAJERO', etiqueta: 'Cajero', icono: 'fa-solid fa-cash-register', activo: 'ring-sky-500/40 text-sky-600' },
    { valor: 'ADMINISTRADOR', etiqueta: 'Administrador', icono: 'fa-solid fa-user-shield', activo: 'ring-amber-500/40 text-amber-600' }
];
const OPCIONES_TURNO = [
    { valor: '1', etiqueta: 'Mañana', icono: 'fa-solid fa-sun', activo: 'ring-amber-500/40 text-amber-600' },
    { valor: '2', etiqueta: 'Tarde', icono: 'fa-solid fa-moon', activo: 'ring-indigo-500/40 text-indigo-600' }
];
const OPCIONES_ESTADO = [
    { valor: 'true', etiqueta: 'Activo', icono: 'fa-solid fa-circle-check', activo: 'ring-emerald-500/40 text-emerald-600' },
    { valor: 'false', etiqueta: 'Inactivo', icono: 'fa-solid fa-circle-xmark', activo: 'ring-red-500/40 text-red-600' }
];

const iconoTurno = (turno) => {
    const s = String(turno).toLowerCase();
    if (s.includes('ma')) return 'fa-solid fa-sun text-amber-500';
    if (s.includes('tar')) return 'fa-solid fa-moon text-indigo-500';
    return 'fa-regular fa-clock text-[var(--texto-secundario)]';
};

const UsuariosTurnos = () => {
    const { usuario } = useContext(AuthContext);

    const [usuariosLista, setUsuariosLista] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [verInactivos, setVerInactivos] = useState(false);
    const [animandoTabla, setAnimandoTabla] = useState(false);
    const [busqueda, setBusqueda] = useState('');

    const [modalVisible, setModalVisible] = useState(false);
    const [modoEdicion, setModoEdicion] = useState(false);
    const [animacionModal, setAnimacionModal] = useState('');

    const [formId, setFormId] = useState('');
    const [formNombre, setFormNombre] = useState('');
    const [formUsername, setFormUsername] = useState('');
    const [formRol, setFormRol] = useState('CAJERO');
    const [formEstado, setFormEstado] = useState('true');
    const [formTurno, setFormTurno] = useState('1');
    const [formPassword, setFormPassword] = useState('');
    const [verPassword, setVerPassword] = useState(false);

    const esAdmin = String(usuario?.rol || '').toUpperCase() === 'ADMINISTRADOR';

    useEffect(() => {
        let isMounted = true;

        const fetchData = async () => {
            if (!esAdmin) return;
            setCargando(true);
            try {
                const res = await api.get('/admin/usuarios', { params: { t: new Date().getTime() } });
                if (isMounted) setUsuariosLista(res.data);
            } catch (error) {
                console.error(error);
                if (isMounted) sileo.error({ title: 'Error', description: 'No se pudieron cargar los usuarios' });
            } finally {
                if (isMounted) setCargando(false);
            }
        };

        fetchData();

        return () => { isMounted = false; };
    }, [esAdmin, refreshTrigger]);

    const forzarActualizacion = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    const cambiarVistaInactivos = (estadoNuevo) => {
        if (estadoNuevo === verInactivos) return;
        setAnimandoTabla(true);
        setTimeout(() => {
            setVerInactivos(estadoNuevo);
            setAnimandoTabla(false);
        }, 150);
    };

    const abrirModalNuevo = () => {
        setModoEdicion(false);
        setFormId('');
        setFormNombre('');
        setFormUsername('');
        setFormRol('CAJERO');
        setFormEstado('true');
        setFormTurno('1');
        setFormPassword('');
        setVerPassword(false);
        setAnimacionModal('mostrar');
        setModalVisible(true);
    };

    const abrirModalEditar = (item) => {
        setModoEdicion(true);

        setFormId(item.usuarioId || item.usuarioID || item.UsuarioID || item.usuarioid || item.id);
        setFormNombre(item.nombreCompleto || item.NombreCompleto || item.nombrecompleto);
        setFormUsername(item.username || item.Username);

        const rolMayus = String(item.rol || item.Rol || 'CAJERO').toUpperCase();
        setFormRol(rolMayus.includes('ADMIN') ? 'ADMINISTRADOR' : 'CAJERO');

        const activo = item.activo === true || item.Activo === true || String(item.activo) === 'true';
        setFormEstado(activo ? 'true' : 'false');

        const turnoId = item.turnoId || item.TurnoID || item.turnoid || 1;
        setFormTurno(String(turnoId));

        setFormPassword('');
        setVerPassword(false);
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

        if (!modoEdicion && (!formPassword || formPassword.trim() === '')) {
            sileo.warning({ title: 'Atención', description: 'Debe ingresar una contraseña para el nuevo usuario' });
            return;
        }

        let rolParseado = (formRol === 'ADMINISTRADOR') ? 1 : 2;

        const payload = {
            nombreCompleto: formNombre,
            username: formUsername,
            rolId: rolParseado,
            rolID: rolParseado,
            turnoId: parseInt(formTurno),
            turnoID: parseInt(formTurno)
        };

        if (formPassword && formPassword.trim() !== '') {
            payload.password = formPassword;
        }

        try {
            if (modoEdicion) {
                payload.usuarioId = parseInt(formId);
                payload.usuarioID = parseInt(formId);
                payload.activo = formEstado === 'true';

                await api.put('/admin/usuario', payload);
                sileo.success({ title: 'Actualizado', description: 'Usuario actualizado correctamente' });
            } else {
                const uidActual = usuario?.usuarioID || usuario?.UsuarioID;
                payload.adminId = parseInt(uidActual);
                payload.adminID = parseInt(uidActual);
                payload.activo = true;

                await api.post('/admin/usuario', payload);
                sileo.success({ title: 'Creado', description: 'Usuario registrado correctamente' });
            }

            cerrarModal();
            forzarActualizacion();
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.mensaje || error.response?.data?.error || 'Error al guardar el usuario';
            sileo.error({ title: 'Error', description: msg });
        }
    };

    const handleEliminar = async (idUsuario) => {
        const confirmacion = await Swal.fire({
            html: `
                <div class="flex flex-col items-center mt-2">
                    <div class="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-5 shadow-[0_10px_20px_-5px_rgba(239,68,68,0.3)]">
                        <i class="fa-solid fa-user-xmark text-4xl animate-pulse"></i>
                    </div>
                    <h2 class="text-2xl font-black text-[var(--texto-principal)] tracking-tight mb-2 transition-colors">¿Desactivar Usuario?</h2>
                    <p class="text-[var(--texto-secundario)] font-medium text-sm text-center px-2 transition-colors">
                        El usuario quedará <b class="text-red-500">inhabilitado</b> para entrar al sistema.
                    </p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fa-solid fa-user-xmark mr-2"></i> Sí, Desactivar',
            cancelButtonText: 'Cancelar',
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[2.5rem] p-6 border border-[var(--border-color)] bg-[var(--color-header)] shadow-2xl max-w-md w-full transition-colors',
                actions: 'flex flex-row justify-center gap-4 w-full mt-6 px-2 pb-2 box-border',
                confirmButton: 'whitespace-nowrap flex-1 bg-red-600 hover:bg-red-700 text-white rounded-2xl py-3.5 px-4 font-bold shadow-md hover:shadow-lg transition-all text-sm outline-none m-0',
                cancelButton: 'whitespace-nowrap flex-1 bg-[var(--color-header)] border-2 border-[var(--border-color)] hover:bg-[var(--color-fondo-app)] text-[var(--texto-principal)] rounded-2xl py-3.5 px-4 font-bold transition-all text-sm outline-none m-0'
            }
        });

        if (confirmacion.isConfirmed) {
            try {
                await api.delete(`/admin/usuario/${idUsuario}`);
                sileo.success({ title: 'Éxito', description: 'Usuario Desactivado' });
                forzarActualizacion();
            } catch (error) {
                console.error(error);
                sileo.error({ title: 'Error', description: 'No se pudo desactivar el usuario' });
            }
        }
    };

    const formatearTurno = (textoTurno) => {
        if (!textoTurno) return '-';
        const str = String(textoTurno).toLowerCase();
        return str.charAt(0).toUpperCase() + str.slice(1);
    };

    /* ---------- Datos normalizados ---------- */
    const filas = usuariosLista
        .map(u => {
            const uid = u.usuarioId || u.usuarioID || u.UsuarioID || u.usuarioid || u.id;
            const rolNombre = u.rol || u.Rol || 'CAJERO';
            return {
                uid,
                raw: u,
                rolNombre,
                esAdminRol: String(rolNombre).toUpperCase().includes('ADMIN'),
                esActivo: (u.activo === true || u.Activo === true || String(u.activo) === "true"),
                nombre: u.nombreCompleto || u.NombreCompleto || u.nombrecompleto || '',
                uname: u.username || u.Username || '',
                turno: formatearTurno(u.turnoActual || u.TurnoActual || u.turnoactual || '-')
            };
        })
        .filter(f => f.uid);

    const totalActivos = filas.filter(f => f.esActivo).length;
    const totalInactivos = filas.length - totalActivos;
    const totalAdmins = filas.filter(f => f.esActivo && f.esAdminRol).length;
    const totalCajeros = totalActivos - totalAdmins;

    const termino = busqueda.trim().toLowerCase();
    const usuariosFiltrados = filas.filter(f => {
        if (verInactivos ? f.esActivo : !f.esActivo) return false;
        if (!termino) return true;
        return f.nombre.toLowerCase().includes(termino) || f.uname.toLowerCase().includes(termino);
    });

    const kpis = [
        { titulo: 'Usuarios activos', valor: totalActivos, icono: 'fa-solid fa-user-check', tono: 'bg-emerald-500/10 text-emerald-600' },
        { titulo: 'Administradores', valor: totalAdmins, icono: 'fa-solid fa-user-shield', tono: 'bg-amber-500/10 text-amber-600' },
        { titulo: 'Cajeros', valor: totalCajeros, icono: 'fa-solid fa-cash-register', tono: 'bg-sky-500/10 text-sky-600' },
        { titulo: 'Inactivos', valor: totalInactivos, icono: 'fa-solid fa-user-slash', tono: 'bg-red-500/10 text-red-600' }
    ];

    const th = 'py-3.5 px-4 text-xs font-semibold text-[var(--texto-secundario)] whitespace-nowrap';

    const renderRol = (f) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${f.esAdminRol ? 'bg-amber-500/10 text-amber-600' : 'bg-sky-500/10 text-sky-600'}`}>
            <i className={f.esAdminRol ? 'fa-solid fa-user-shield' : 'fa-solid fa-cash-register'}></i>
            {f.rolNombre}
        </span>
    );

    const renderEstado = (activo) => (
        activo ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-bold whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Activo
            </span>
        ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 text-xs font-bold whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Inactivo
            </span>
        )
    );

    const renderAvatar = (f) => (
        <div className={`w-10 h-10 rounded-full grid place-items-center font-black text-sm shrink-0 ${f.esAdminRol ? 'bg-amber-500/10 text-amber-600' : 'bg-sky-500/10 text-sky-600'}`}>
            {(f.nombre || f.uname || '?').charAt(0).toUpperCase()}
        </div>
    );

    const renderAcciones = (f) => (
        <div className="flex justify-end gap-2">
            <button
                type="button"
                className={`w-9 h-9 rounded-xl bg-[var(--color-header)] border border-[var(--border-color)] text-[var(--texto-principal)] hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/40 transition-colors flex items-center justify-center ${FOCO}`}
                onClick={() => abrirModalEditar(f.raw)}
                title="Editar Usuario"
                aria-label={`Editar ${f.nombre}`}
            >
                <i className="fa-solid fa-pen text-xs"></i>
            </button>
            {f.esActivo && (
                <button
                    type="button"
                    className="w-9 h-9 rounded-xl bg-[var(--color-header)] border border-[var(--border-color)] text-red-500 hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/40 transition-colors flex items-center justify-center outline-none focus-visible:ring-4 focus-visible:ring-red-500/20"
                    onClick={() => handleEliminar(f.uid)}
                    title="Desactivar Usuario"
                    aria-label={`Desactivar ${f.nombre}`}
                >
                    <i className="fa-solid fa-user-xmark text-xs"></i>
                </button>
            )}
        </div>
    );

    if (!esAdmin) {
        return (
            <section className="animate-fade-in w-full max-w-full">
                <div className="text-center py-16 px-4">
                    <i className="fa-solid fa-lock text-6xl text-red-500 mb-4"></i>
                    <h2 className="text-2xl font-bold text-[var(--texto-principal)] transition-colors">Acceso Denegado</h2>
                    <p className="text-[var(--texto-secundario)] mt-2 transition-colors">Esta sección es exclusiva para Administradores.</p>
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

            <section className="animate-fade-in w-full max-w-full pb-8 pt-2 flex flex-col gap-4">

                {/* ================= BARRA SUPERIOR ================= */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black text-[var(--texto-principal)] tracking-tight flex items-center gap-3">
                            <i className="fa-solid fa-users"></i>
                            Gestión de usuarios
                        </h2>
                        <p className="text-sm text-[var(--texto-secundario)] font-medium mt-1">
                            Crea y administra accesos y turnos.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative w-full sm:w-64">
                            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--texto-secundario)] text-xs"></i>
                            <label htmlFor="buscar-usuario" className="sr-only">Buscar usuario</label>
                            <input
                                id="buscar-usuario"
                                type="text"
                                placeholder="Buscar por nombre o usuario"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                className="w-full bg-[var(--color-header)] border-2 border-[var(--border-color)] rounded-xl pl-9 pr-3 py-2.5 text-sm font-medium text-[var(--texto-principal)] outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-[var(--texto-secundario)]/60"
                            />
                        </div>

                        <button
                            type="button"
                            className={`bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg transition-all px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 group ${FOCO}`}
                            onClick={abrirModalNuevo}
                        >
                            <i className="fa-solid fa-user-plus transition-transform duration-300 group-hover:scale-110"></i>
                            Nuevo usuario
                        </button>
                    </div>
                </div>

                {/* ================= RESUMEN ================= */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {kpis.map(k => (
                        <div key={k.titulo} className="flex items-center gap-3 bg-[var(--color-header)] border border-[var(--border-color)] rounded-2xl p-4">
                            <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${k.tono}`}>
                                <i className={k.icono}></i>
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--texto-secundario)]">{k.titulo}</p>
                                <p className="text-xl font-black text-[var(--texto-principal)] tabular-nums">{k.valor}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ================= LISTADO ================= */}
                <div className="bg-[var(--color-header)] rounded-3xl shadow-sm border border-[var(--border-color)] overflow-hidden transition-colors duration-300">

                    <div className="flex items-center justify-between gap-3 p-3 border-b border-[var(--border-color)] bg-[var(--color-fondo-app)]">
                        <div role="tablist" aria-label="Estado de usuarios" className="inline-flex p-1 rounded-xl bg-[var(--color-header)] border border-[var(--border-color)]">
                            {[
                                { id: false, etiqueta: 'Activos', total: totalActivos },
                                { id: true, etiqueta: 'Inactivos', total: totalInactivos }
                            ].map(t => {
                                const activo = verInactivos === t.id;
                                return (
                                    <button
                                        key={String(t.id)}
                                        type="button"
                                        role="tab"
                                        aria-selected={activo}
                                        onClick={() => cambiarVistaInactivos(t.id)}
                                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 ${FOCO} ${
                                            activo
                                                ? 'bg-[var(--color-fondo-app)] text-[var(--texto-principal)] border border-[var(--border-color)]'
                                                : 'text-[var(--texto-secundario)] border border-transparent hover:text-[var(--texto-principal)]'
                                        }`}
                                    >
                                        {t.etiqueta}
                                        <span className={`text-xs px-1.5 py-0.5 rounded-md tabular-nums ${activo ? 'bg-[var(--color-header)]' : 'bg-[var(--color-fondo-app)]'}`}>{t.total}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="hidden sm:block text-xs font-semibold text-[var(--texto-secundario)] pr-2">
                            {usuariosFiltrados.length} {usuariosFiltrados.length === 1 ? 'resultado' : 'resultados'}
                        </p>
                    </div>

                    <div className={`transition-opacity duration-200 ease-in-out ${animandoTabla ? 'opacity-0' : 'opacity-100'}`}>
                        {cargando ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-20 text-[var(--texto-secundario)]">
                                <i className="fa-solid fa-circle-notch fa-spin text-3xl text-blue-500"></i>
                                <span className="font-semibold text-sm">Cargando usuarios...</span>
                            </div>
                        ) : usuariosFiltrados.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-2 py-20 text-[var(--texto-secundario)]">
                                <div className="w-16 h-16 rounded-full bg-[var(--color-fondo-app)] grid place-items-center mb-2">
                                    <i className="fa-solid fa-users-slash text-2xl"></i>
                                </div>
                                <span className="font-bold">
                                    {termino ? 'Sin coincidencias para tu búsqueda' : `No hay usuarios ${verInactivos ? 'inactivos' : 'activos'} registrados`}
                                </span>
                            </div>
                        ) : (
                            <>
                                {/* Tabla (escritorio) */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-[var(--border-color)]">
                                                <th className={`${th} w-16`}>ID</th>
                                                <th className={th}>Usuario</th>
                                                <th className={th}>Turno</th>
                                                <th className={th}>Rol</th>
                                                <th className={th}>Estado</th>
                                                <th className={`${th} text-right`}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--border-color)]">
                                            {usuariosFiltrados.map(f => (
                                                <tr key={f.uid} className={`transition-colors duration-200 hover:bg-[var(--color-fondo-app)] ${!f.esActivo ? 'opacity-60' : ''}`}>
                                                    <td className="py-3.5 px-4 text-sm font-semibold tabular-nums text-[var(--texto-secundario)]">#{f.uid}</td>
                                                    <td className="py-3.5 px-4">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            {renderAvatar(f)}
                                                            <div className="min-w-0 leading-tight">
                                                                <p className="font-bold text-sm text-[var(--texto-principal)] truncate">{f.nombre}</p>
                                                                <p className="text-xs font-medium text-[var(--texto-secundario)] truncate">@{f.uname}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-4 whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--texto-principal)]">
                                                            <i className={iconoTurno(f.turno)}></i> {f.turno}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4">{renderRol(f)}</td>
                                                    <td className="py-3.5 px-4">{renderEstado(f.esActivo)}</td>
                                                    <td className="py-3.5 px-4">{renderAcciones(f)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Tarjetas (móvil) */}
                                <ul className="md:hidden divide-y divide-[var(--border-color)]">
                                    {usuariosFiltrados.map(f => (
                                        <li key={f.uid} className={`p-4 flex flex-col gap-3 ${!f.esActivo ? 'opacity-60' : ''}`}>
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {renderAvatar(f)}
                                                    <div className="min-w-0 leading-tight">
                                                        <p className="font-bold text-sm text-[var(--texto-principal)] truncate">{f.nombre}</p>
                                                        <p className="text-xs font-medium text-[var(--texto-secundario)] truncate">@{f.uname} · #{f.uid}</p>
                                                    </div>
                                                </div>
                                                {renderAcciones(f)}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {renderRol(f)}
                                                {renderEstado(f.esActivo)}
                                                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--texto-secundario)]">
                                                    <i className={iconoTurno(f.turno)}></i> {f.turno}
                                                </span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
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
                        aria-labelledby="titulo-modal-usuario"
                        className={`bg-[var(--color-header)] w-full max-w-xl rounded-[2rem] shadow-2xl flex flex-col max-h-[95vh] border border-[var(--border-color)] transform transition-all duration-300 ${animacionModal === 'mostrar' ? 'scale-100 translate-y-0' : 'scale-95 translate-y-8'}`}
                    >
                        <div className="flex items-center gap-4 p-6 pb-5 border-b border-[var(--border-color)]">
                            <div className="w-12 h-12 bg-blue-500/10 rounded-2xl grid place-items-center text-blue-600 shrink-0">
                                <i className={`fa-solid ${modoEdicion ? 'fa-user-pen' : 'fa-user-plus'} text-xl`}></i>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h2 id="titulo-modal-usuario" className="text-xl font-black text-[var(--texto-principal)] tracking-tight m-0">
                                    {modoEdicion ? 'Editar usuario' : 'Nuevo usuario'}
                                </h2>
                                <p className="text-[var(--texto-secundario)] font-medium text-sm mt-0.5">
                                    Administra los accesos, roles y turnos del personal.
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
                            <div className="p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <Campo id="u-nombre" etiqueta="Nombre completo">
                                    <div className="relative flex items-center">
                                        <i className="fa-solid fa-user absolute left-4 text-[var(--texto-secundario)]"></i>
                                        <input
                                            id="u-nombre"
                                            type="text"
                                            className={INPUT}
                                            placeholder="Ej: Juan Perez"
                                            value={formNombre}
                                            onChange={(e) => setFormNombre(e.target.value)}
                                            required
                                        />
                                    </div>
                                </Campo>

                                <Campo id="u-username" etiqueta="Usuario (login)">
                                    <div className="relative flex items-center">
                                        <i className="fa-solid fa-at absolute left-4 text-[var(--texto-secundario)]"></i>
                                        <input
                                            id="u-username"
                                            type="text"
                                            className={INPUT}
                                            placeholder="Ej: jperez"
                                            value={formUsername}
                                            onChange={(e) => setFormUsername(e.target.value)}
                                            required
                                            autoComplete="off"
                                        />
                                    </div>
                                </Campo>

                                <Campo id="u-rol" etiqueta="Rol">
                                    <Segmentado etiqueta="Rol" opciones={OPCIONES_ROL} valor={formRol} onChange={setFormRol} />
                                </Campo>

                                <Campo id="u-turno" etiqueta="Turno asignado">
                                    <Segmentado etiqueta="Turno asignado" opciones={OPCIONES_TURNO} valor={formTurno} onChange={setFormTurno} />
                                </Campo>

                                {modoEdicion && (
                                    <Campo id="u-estado" etiqueta="Estado">
                                        <Segmentado etiqueta="Estado" opciones={OPCIONES_ESTADO} valor={formEstado} onChange={setFormEstado} />
                                    </Campo>
                                )}

                                <Campo id="u-password" etiqueta="Contraseña" opcional={modoEdicion} className={modoEdicion ? '' : 'sm:col-span-2'}>
                                    <div className="relative flex items-center">
                                        <i className="fa-solid fa-lock absolute left-4 text-[var(--texto-secundario)]"></i>
                                        <input
                                            id="u-password"
                                            type={verPassword ? 'text' : 'password'}
                                            className={`${INPUT} pr-12 tracking-widest placeholder:tracking-normal`}
                                            placeholder={modoEdicion ? "••••••••" : "Ingrese contraseña"}
                                            value={formPassword}
                                            onChange={(e) => setFormPassword(e.target.value)}
                                            autoComplete="new-password"
                                        />
                                        <button
                                            type="button"
                                            aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                            onClick={() => setVerPassword(!verPassword)}
                                            className={`absolute right-2 w-8 h-8 rounded-lg grid place-items-center text-[var(--texto-secundario)] hover:text-[var(--texto-principal)] hover:bg-[var(--color-fondo-app)] transition-colors ${FOCO}`}
                                        >
                                            <i className={`fa-solid ${verPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                        </button>
                                    </div>
                                </Campo>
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
                                    <i className="fa-solid fa-floppy-disk mr-2"></i> Guardar usuario
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default UsuariosTurnos;