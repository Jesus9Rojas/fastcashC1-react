import { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import Swal from 'sweetalert2';
import { sileo, Toaster } from 'sileo';

/* ---------- Filtro por medio de pago (chips, sin desplegable: nada que se corte) ---------- */
const OPCIONES_PAGO = [
    { id: '', nombre: 'Todos los Medios', icono: 'fa-solid fa-layer-group', iconoInactivo: 'text-[var(--texto-secundario)]', activo: 'border-[var(--texto-principal)] bg-[var(--texto-principal)] text-[var(--color-header)]' },
    { id: 'EFECTIVO', nombre: 'Efectivo', icono: 'fa-solid fa-money-bill-wave', iconoInactivo: 'text-green-600', activo: 'border-green-600 bg-green-500/10 text-green-600' },
    { id: 'QR', nombre: 'Billeteras (QR)', icono: 'fa-solid fa-qrcode', iconoInactivo: 'text-purple-600', activo: 'border-purple-600 bg-purple-500/10 text-purple-600' },
    { id: 'TARJETA', nombre: 'Tarjetas (POS)', icono: 'fa-regular fa-credit-card', iconoInactivo: 'text-blue-600', activo: 'border-blue-600 bg-blue-500/10 text-blue-600' },
    { id: 'TRANSFERENCIA', nombre: 'Transferencias', icono: 'fa-solid fa-money-bill-transfer', iconoInactivo: 'text-emerald-600', activo: 'border-emerald-600 bg-emerald-500/10 text-emerald-600' }
];

const ESTILOS_MEDIO = {
    QR: { icono: 'fa-solid fa-qrcode', caja: 'bg-purple-500/10 text-purple-600', etiqueta: 'QR' },
    TARJETA: { icono: 'fa-regular fa-credit-card', caja: 'bg-blue-500/10 text-blue-600', etiqueta: 'Tarjeta' },
    TRANSFERENCIA: { icono: 'fa-solid fa-money-bill-transfer', caja: 'bg-emerald-500/10 text-emerald-600', etiqueta: 'Transferencia' },
    OTRO: { icono: 'fa-solid fa-wallet', caja: 'bg-gray-500/10 text-gray-600', etiqueta: '' },
    EFECTIVO: { icono: 'fa-solid fa-money-bill-wave', caja: 'bg-green-500/10 text-green-600', etiqueta: 'Efectivo' }
};

const fmt = (n) => Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const HistorialVentas = () => {
    const { usuario, cajaAbierta } = useContext(AuthContext);

    const [ventas, setVentas] = useState([]);
    const [cargando, setCargando] = useState(false);

    const [usuariosFiltro, setUsuariosFiltro] = useState([]);
    const [filtroSeleccionado, setFiltroSeleccionado] = useState('');
    const [filtroPago, setFiltroPago] = useState('');

    const [busquedaUsuario, setBusquedaUsuario] = useState('');
    const [dropdownAbierto, setDropdownAbierto] = useState(false);

    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const dropdownRef = useRef(null);

    const esAdmin = String(usuario?.rol || '').toUpperCase() === 'ADMINISTRADOR';

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownAbierto(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        let isMounted = true;
        const cargarUsuariosFiltro = async () => {
            if (!esAdmin) return;
            try {
                const res = await api.get('/admin/usuarios');
                if (isMounted) setUsuariosFiltro(res.data);
            } catch (error) {
                console.error(error);
            }
        };
        cargarUsuariosFiltro();
        return () => { isMounted = false; };
    }, [esAdmin]);

    useEffect(() => {
        let isMounted = true;

        const fetchData = async () => {
            if (!usuario) return;
            setCargando(true);
            try {
                const uid = usuario?.usuarioID || usuario?.UsuarioID;
                const parametros = {};

                if (esAdmin) {
                    if (filtroSeleccionado) parametros.filtro = filtroSeleccionado;
                    if (filtroPago) parametros.medioPago = filtroPago;
                }

                const res = await api.get(`/ventas/historial/${uid}`, { params: parametros });
                if (isMounted) setVentas(res.data);
            } catch (error) {
                console.error(error);
            } finally {
                if (isMounted) setCargando(false);
            }
        };
        fetchData();
        return () => { isMounted = false; };
    }, [usuario, filtroSeleccionado, filtroPago, refreshTrigger]);

    const cargarHistorial = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    const handleAnular = async (ventaID) => {
        if (!cajaAbierta) {
            sileo.warning({ title: 'Caja Cerrada', description: 'No se puede anular con la caja cerrada' });
            return;
        }
        const confirmacion = await Swal.fire({
            html: `
                <div class="flex flex-col items-center mt-2">
                    <div class="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-5 shadow-[0_10px_20px_-5px_rgba(239,68,68,0.3)]">
                        <i class="fa-solid fa-triangle-exclamation text-4xl animate-pulse"></i>
                    </div>
                    <h2 class="text-2xl font-black text-[var(--texto-principal)] tracking-tight mb-2 transition-colors">¿Anular esta venta?</h2>
                    <p class="text-[var(--texto-secundario)] font-medium text-sm text-center px-2 transition-colors">
                        Esta acción es <b class="text-red-500">irreversible</b> y afectará el cuadre de caja en tiempo real.
                    </p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fa-solid fa-trash-can mr-2"></i> Anular Venta',
            cancelButtonText: 'Mantener',
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[2rem] p-6 border-2 border-[var(--border-color)] bg-[var(--color-header)] shadow-2xl max-w-md w-full transition-colors',
                actions: 'flex flex-row justify-center gap-4 w-full mt-6 px-2 pb-2 box-border',
                confirmButton: 'whitespace-nowrap flex-1 bg-red-600 hover:bg-red-700 text-white rounded-2xl py-3.5 px-4 font-bold shadow-md hover:shadow-lg transition-all text-sm outline-none m-0',
                cancelButton: 'whitespace-nowrap flex-1 bg-[var(--color-header)] border-2 border-[var(--border-color)] hover:bg-[var(--color-fondo-app)] text-[var(--texto-principal)] rounded-2xl py-3.5 px-4 font-bold transition-all text-sm outline-none m-0'
            }
        });

        if (confirmacion.isConfirmed) {
            try {
                const uid = usuario?.usuarioID || usuario?.UsuarioID;
                const payload = {
                    ventaID: parseInt(ventaID),
                    ventaId: parseInt(ventaID),
                    usuarioID: parseInt(uid),
                    usuarioId: parseInt(uid),
                    motivo: "Anulación Manual"
                };
                await api.post('/ventas/anular', payload);
                sileo.success({ title: 'Venta Anulada', description: 'La venta se anuló correctamente' });
                cargarHistorial();
            } catch (error) {
                const msg = error.response?.data?.mensaje || error.response?.data?.error || "Error al anular la venta";
                sileo.error({ title: 'Error', description: msg });
            }
        }
    };

    /* ---------- Medio de pago: misma lógica de detección, presentada en dos líneas ---------- */
    const infoMedioPago = (v) => {
        const formaPagoStr = String(v.formapago || v.FormaPago || v.formaPago || '').toUpperCase().trim();
        const entidadStr = String(v.entidad || v.Entidad || v.entidadbancaria || v.EntidadBancaria || '').toUpperCase().trim();
        const entidadValida = entidadStr && !['UNDEFINED', 'NULL', '-'].includes(entidadStr);

        let clave = 'EFECTIVO';
        if (['QR', 'YAPE', 'PLIN'].includes(formaPagoStr)) clave = 'QR';
        else if (formaPagoStr === 'TARJETA') clave = 'TARJETA';
        else if (formaPagoStr === 'TRANSFERENCIA') clave = 'TRANSFERENCIA';
        else if (formaPagoStr !== '') clave = 'OTRO';

        const estilo = ESTILOS_MEDIO[clave];
        const etiqueta = clave === 'OTRO' ? formaPagoStr : estilo.etiqueta;

        if (clave === 'EFECTIVO') return { ...estilo, titulo: 'EFECTIVO', subtitulo: '' };
        if (entidadValida) return { ...estilo, titulo: entidadStr, subtitulo: etiqueta };
        return { ...estilo, titulo: formaPagoStr, subtitulo: '' };
    };

    const renderMedio = (medio) => (
        <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${medio.caja}`}>
                <i className={`${medio.icono} text-sm`}></i>
            </div>
            <div className="min-w-0 leading-tight">
                <p className="font-bold text-sm text-[var(--texto-principal)] truncate">{medio.titulo}</p>
                {medio.subtitulo && <p className="text-xs font-medium text-[var(--texto-secundario)] truncate">{medio.subtitulo}</p>}
            </div>
        </div>
    );

    const renderEstado = (esAnulado) => {
        if (esAnulado) {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 text-xs font-bold whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Anulado
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-bold whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Pagado
            </span>
        );
    };

    const renderAccion = (f) => (
        f.esAnulado ? (
            <span className="text-xs font-semibold text-[var(--texto-secundario)]">—</span>
        ) : (
            <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-500/30 hover:bg-red-500/10 hover:text-red-600 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-red-500/20"
                onClick={() => handleAnular(f.vID)}
            >
                <i className="fa-solid fa-trash-can"></i> Anular
            </button>
        )
    );

    /* ---------- Datos normalizados para tabla y tarjetas móviles ---------- */
    const filas = ventas.map((v, idx) => {
        const vID = v.ventaid || v.VentaID || v.ventaID;
        const cajero = String(v.cajero || v.Cajero || 'Sistema');
        const familia = v.familia || v.Familia || 'Varios';
        const refOp = v.refoperacion || v.RefOperacion || v.comprobante || v.Comprobante || '-';
        const monto = parseFloat(v.importetotal || v.ImporteTotal || v.monto || v.Monto || 0);
        const estado = String(v.estado || v.Estado || '').toUpperCase();
        const fechaEmision = v.fechaemision || v.FechaEmision || v.fechaEmision;
        const hora = fechaEmision
            ? new Date(fechaEmision).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
            : '--:--';

        return { key: vID || idx, vID, cajero, familia, refOp, monto, esAnulado: estado === 'ANULADO', hora, medio: infoMedioPago(v) };
    });

    const vigentes = filas.filter(f => !f.esAnulado);
    const totalCobrado = vigentes.reduce((acc, f) => acc + f.monto, 0);
    const promedio = vigentes.length > 0 ? totalCobrado / vigentes.length : 0;
    const totalAnuladas = filas.length - vigentes.length;

    const kpis = [
        { titulo: 'Total cobrado', valor: `S/ ${fmt(totalCobrado)}`, icono: 'fa-solid fa-sack-dollar', tono: 'bg-emerald-500/10 text-emerald-600' },
        { titulo: 'Ventas', valor: vigentes.length, icono: 'fa-solid fa-receipt', tono: 'bg-blue-500/10 text-blue-600' },
        { titulo: 'Ticket promedio', valor: `S/ ${fmt(promedio)}`, icono: 'fa-solid fa-chart-simple', tono: 'bg-purple-500/10 text-purple-600' },
        { titulo: 'Anuladas', valor: totalAnuladas, icono: 'fa-solid fa-ban', tono: 'bg-red-500/10 text-red-600' }
    ];

    /* ---------- Filtro de usuarios ---------- */
    const usuariosFiltrados = usuariosFiltro.filter(u => {
        const nombre = String(u.nombreCompleto || u.NombreCompleto || u.nombre || u.Nombre || u.username || '').toLowerCase();
        return nombre.includes(busquedaUsuario.toLowerCase());
    });

    const userObj = usuariosFiltro.find(u => String(u.usuarioID || u.UsuarioID || u.usuarioId || u.usuarioid || u.id) === String(filtroSeleccionado));
    const nombreSeleccionado = filtroSeleccionado
        ? (userObj?.nombreCompleto || userObj?.NombreCompleto || userObj?.nombre || userObj?.Nombre || userObj?.username || '')
        : 'Todos los Usuarios';

    const foco = 'outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20';
    const th = 'py-3.5 px-4 text-xs font-semibold text-[var(--texto-secundario)] whitespace-nowrap';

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

                {/* ================= BARRA SUPERIOR =================
                    Fuera de cualquier contenedor con overflow-hidden y con z-30,
                    así el desplegable de usuarios nunca se corta ni queda bajo la tabla. */}
                <div className="relative z-30 flex flex-col gap-4">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl md:text-3xl font-black text-[var(--texto-principal)] tracking-tight flex items-center gap-3">
                                <i className="fa-solid fa-clock-rotate-left"></i>
                                Registro de ventas
                            </h2>
                            <p className="text-sm text-[var(--texto-secundario)] font-medium mt-1">
                                Supervisión y control de transacciones en tiempo real.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {esAdmin && (
                                <div className="relative w-full sm:w-64" ref={dropdownRef}>
                                    <button
                                        type="button"
                                        aria-haspopup="listbox"
                                        aria-expanded={dropdownAbierto}
                                        onClick={() => setDropdownAbierto(!dropdownAbierto)}
                                        className={`w-full flex items-center justify-between gap-3 bg-[var(--color-header)] border-2 px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--texto-principal)] transition-colors ${foco} ${dropdownAbierto ? 'border-blue-500' : 'border-[var(--border-color)] hover:bg-[var(--color-fondo-app)]'}`}
                                    >
                                        <span className="flex items-center gap-2.5 truncate">
                                            <i className="fa-solid fa-users text-blue-500"></i>
                                            <span className="truncate">{nombreSeleccionado}</span>
                                        </span>
                                        <i className={`fa-solid fa-chevron-down text-[var(--texto-secundario)] transition-transform duration-300 text-xs ${dropdownAbierto ? 'rotate-180 text-blue-500' : ''}`}></i>
                                    </button>

                                    {dropdownAbierto && (
                                        <div className="absolute top-full right-0 mt-2 w-full sm:w-72 bg-[var(--color-header)] border border-[var(--border-color)] rounded-2xl shadow-xl z-50 overflow-hidden flex flex-col animate-[fade-slide-down_0.15s_ease-out_forwards]">
                                            <div className="p-3 border-b border-[var(--border-color)] bg-[var(--color-fondo-app)]">
                                                <div className="relative">
                                                    <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-[var(--texto-secundario)] text-xs"></i>
                                                    <input
                                                        type="text"
                                                        placeholder="Buscar usuario..."
                                                        value={busquedaUsuario}
                                                        onChange={(e) => setBusquedaUsuario(e.target.value)}
                                                        className="w-full bg-[var(--color-header)] border border-[var(--border-color)] rounded-lg pl-8 pr-3 py-2 text-sm font-medium text-[var(--texto-principal)] outline-none focus:border-blue-500 transition-colors"
                                                    />
                                                </div>
                                            </div>
                                            <div role="listbox" className="max-h-60 overflow-y-auto custom-scrollbar p-2">
                                                <button
                                                    type="button"
                                                    role="option"
                                                    aria-selected={filtroSeleccionado === ''}
                                                    onClick={() => { setFiltroSeleccionado(''); setDropdownAbierto(false); setBusquedaUsuario(''); }}
                                                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-between ${filtroSeleccionado === '' ? 'bg-blue-500/10 text-blue-600' : 'text-[var(--texto-secundario)] hover:bg-[var(--color-fondo-app)] hover:text-[var(--texto-principal)]'}`}
                                                >
                                                    <span className="truncate"><i className="fa-solid fa-border-all mr-2 w-5 text-center"></i> Todos</span>
                                                    {filtroSeleccionado === '' && <i className="fa-solid fa-check text-blue-600 text-xs"></i>}
                                                </button>
                                                {usuariosFiltrados.map(u => {
                                                    const uid = String(u.usuarioID || u.UsuarioID || u.usuarioId || u.usuarioid || u.id);
                                                    const nombre = u.nombreCompleto || u.NombreCompleto || u.nombre || u.Nombre || u.username;
                                                    const isSel = String(filtroSeleccionado) === uid;
                                                    return (
                                                        <button
                                                            key={uid}
                                                            type="button"
                                                            role="option"
                                                            aria-selected={isSel}
                                                            onClick={() => { setFiltroSeleccionado(uid); setDropdownAbierto(false); setBusquedaUsuario(''); }}
                                                            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-colors mt-1 flex items-center justify-between ${isSel ? 'bg-blue-500/10 text-blue-600' : 'text-[var(--texto-secundario)] hover:bg-[var(--color-fondo-app)] hover:text-[var(--texto-principal)]'}`}
                                                        >
                                                            <span className="truncate"><i className="fa-solid fa-user-astronaut mr-2 w-5 text-center"></i> {nombre}</span>
                                                            {isSel && <i className="fa-solid fa-check text-blue-600 text-xs"></i>}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <button
                                type="button"
                                className={`w-full sm:w-auto bg-[var(--color-header)] border-2 border-[var(--border-color)] text-[var(--texto-principal)] hover:bg-[var(--color-fondo-app)] transition-colors px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed ${foco}`}
                                onClick={cargarHistorial}
                                disabled={cargando}
                            >
                                <i className={`fa-solid fa-rotate-right transition-transform duration-500 group-hover:rotate-180 ${cargando ? 'animate-spin text-blue-500' : 'text-[var(--texto-secundario)]'}`}></i>
                                {cargando ? 'Actualizando' : 'Actualizar'}
                            </button>
                        </div>
                    </div>

                    {esAdmin && (
                        <div role="group" aria-label="Filtrar por medio de pago" className="flex flex-wrap gap-2">
                            {OPCIONES_PAGO.map(op => {
                                const activo = filtroPago === op.id;
                                return (
                                    <button
                                        key={op.id || 'todos'}
                                        type="button"
                                        aria-pressed={activo}
                                        onClick={() => setFiltroPago(op.id)}
                                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 text-sm font-bold transition-colors ${foco} ${
                                            activo
                                                ? op.activo
                                                : 'bg-[var(--color-header)] border-[var(--border-color)] text-[var(--texto-secundario)] hover:text-[var(--texto-principal)] hover:border-[var(--texto-secundario)]'
                                        }`}
                                    >
                                        <i className={`${op.icono} ${activo ? '' : op.iconoInactivo}`}></i>
                                        {op.nombre}
                                    </button>
                                );
                            })}
                        </div>
                    )}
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
                                <p className="text-xl font-black text-[var(--texto-principal)] tabular-nums truncate">{k.valor}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ================= LISTADO ================= */}
                <div className="bg-[var(--color-header)] rounded-3xl shadow-sm border border-[var(--border-color)] overflow-hidden transition-colors duration-300">

                    {cargando ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-20 text-[var(--texto-secundario)]">
                            <i className="fa-solid fa-circle-notch fa-spin text-3xl text-blue-500"></i>
                            <span className="font-semibold text-sm">Cargando registros...</span>
                        </div>
                    ) : filas.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-20 text-[var(--texto-secundario)]">
                            <div className="w-16 h-16 rounded-full bg-[var(--color-fondo-app)] grid place-items-center mb-2">
                                <i className="fa-solid fa-receipt text-2xl"></i>
                            </div>
                            <span className="font-bold">No hay ventas registradas</span>
                            <span className="text-sm">Las transacciones del día aparecerán aquí.</span>
                        </div>
                    ) : (
                        <>
                            {/* Tabla (escritorio) */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-[var(--color-fondo-app)] border-b border-[var(--border-color)]">
                                            <th className={th}>Hora</th>
                                            <th className={th}>Cajero</th>
                                            <th className={th}>Medio de pago</th>
                                            <th className={th}>Familia</th>
                                            <th className={th}>Ref / Op</th>
                                            <th className={`${th} text-right`}>Monto</th>
                                            <th className={`${th} text-center`}>Estado</th>
                                            <th className={`${th} text-right`}>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {filas.map(f => (
                                            <tr
                                                key={f.key}
                                                className={`transition-colors duration-200 hover:bg-[var(--color-fondo-app)] ${f.esAnulado ? 'opacity-60' : ''}`}
                                            >
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    <span className="text-sm font-bold tabular-nums text-[var(--texto-secundario)]">{f.hora}</span>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-full bg-[var(--color-fondo-app)] border border-[var(--border-color)] grid place-items-center text-[var(--texto-principal)] font-bold text-xs shrink-0">
                                                            {f.cajero.charAt(0).toUpperCase()}
                                                        </div>
                                                        <span className="font-bold text-sm text-[var(--texto-principal)] truncate">{f.cajero}</span>
                                                    </div>
                                                </td>
                                                <td className={`py-3.5 px-4 ${f.esAnulado ? 'grayscale' : ''}`}>
                                                    {renderMedio(f.medio)}
                                                </td>
                                                <td className="py-3.5 px-4 text-sm font-semibold text-[var(--texto-principal)]">
                                                    {f.familia}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold font-mono tracking-widest truncate max-w-[140px] bg-[var(--color-fondo-app)] border border-[var(--border-color)] text-[var(--texto-principal)]">
                                                        {f.refOp}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <span className={`font-black text-base tabular-nums ${f.esAnulado ? 'text-[var(--texto-secundario)] line-through' : 'text-[var(--texto-principal)]'}`}>
                                                        S/ {fmt(f.monto)}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center">{renderEstado(f.esAnulado)}</td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">{renderAccion(f)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Tarjetas (móvil) */}
                            <ul className="md:hidden divide-y divide-[var(--border-color)]">
                                {filas.map(f => (
                                    <li key={f.key} className={`p-4 flex flex-col gap-3 ${f.esAnulado ? 'opacity-60' : ''}`}>
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-8 h-8 rounded-full bg-[var(--color-fondo-app)] border border-[var(--border-color)] grid place-items-center text-[var(--texto-principal)] font-bold text-xs shrink-0">
                                                    {f.cajero.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-bold text-sm text-[var(--texto-principal)] truncate">{f.cajero}</span>
                                            </div>
                                            <span className="text-xs font-bold tabular-nums text-[var(--texto-secundario)] whitespace-nowrap">{f.hora}</span>
                                        </div>

                                        <div className="flex items-center justify-between gap-3">
                                            {renderMedio(f.medio)}
                                            <span className={`font-black text-lg tabular-nums whitespace-nowrap ${f.esAnulado ? 'text-[var(--texto-secundario)] line-through' : 'text-[var(--texto-principal)]'}`}>
                                                S/ {fmt(f.monto)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="text-xs font-semibold text-[var(--texto-secundario)] truncate">{f.familia}</span>
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold font-mono tracking-widest truncate max-w-[110px] bg-[var(--color-fondo-app)] border border-[var(--border-color)] text-[var(--texto-principal)]">
                                                    {f.refOp}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {renderEstado(f.esAnulado)}
                                                {renderAccion(f)}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>
            </section>
            <style>
                {`
                    @keyframes fade-slide-down {
                        from { opacity: 0; transform: translateY(-8px) scale(0.98); }
                        to { opacity: 1; transform: translateY(0) scale(1); }
                    }
                `}
            </style>
        </>
    );
};

export default HistorialVentas;