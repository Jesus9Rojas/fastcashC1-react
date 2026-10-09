import { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { sileo, Toaster } from 'sileo';
import gatitoGif from '../assets/img/img/Caminando.gif';

const RESTAR_ALTO = '9rem';
const URL_IA = 'http://localhost:8000/api/extraer-voucher';

const MAPA_ICONOS_VENTAS = {
    'Comestibles': 'fa-solid fa-box',
    'Comestible': 'fa-solid fa-box',
    'Bebidas': 'fa-solid fa-bottle-water',
    'Licores': 'fa-solid fa-wine-bottle',
    'Limpieza': 'fa-solid fa-broom',
    'Cuidado Personal': 'fa-solid fa-pump-soap',
    'Frescos': 'fa-solid fa-apple-whole',
    'Plasticos': 'fa-solid fa-utensils',
    'Libreria': 'fa-solid fa-pen-ruler',
    'Bazar': 'fa-solid fa-shop',
    'Yape': 'fa-solid fa-qrcode',
    'Plin': 'fa-solid fa-qrcode',
    'BCP': 'fa-solid fa-building-columns',
    'BBVA': 'fa-solid fa-building-columns',
    'Interbank': 'fa-solid fa-building-columns',
    'Scotiabank': 'fa-solid fa-building-columns',
    'Efectivo': 'fa-solid fa-money-bill-wave'
};

const COMPROBANTES = [
    { valor: '2', etiqueta: 'Boleta' },
    { valor: '1', etiqueta: 'Factura' },
    { valor: '4', etiqueta: 'Nota' }
];

/* ---------- Contenedor de paso (reutilizable) ---------- */
const Paso = ({ numero, titulo, completo, children, className = '' }) => (
    <section className={`bg-[var(--color-header)] border border-[var(--border-color)] rounded-3xl p-4 xl:p-5 transition-colors duration-300 flex flex-col ${className}`}>
        <header className="flex items-center gap-3 mb-3 shrink-0">
            <span
                className={`w-7 h-7 rounded-full grid place-items-center text-xs font-black shrink-0 transition-colors duration-300 ${
                    completo
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[var(--color-fondo-app)] text-[var(--texto-secundario)] border border-[var(--border-color)]'
                }`}
            >
                {completo ? <i className="fa-solid fa-check text-[10px]"></i> : numero}
            </span>
            <h3 className="text-base font-extrabold text-[var(--texto-principal)] tracking-tight">{titulo}</h3>
        </header>
        {children}
    </section>
);

/* ---------- Fila del ticket ---------- */
const FilaTicket = ({ etiqueta, valor, mono = false }) => (
    <div className="flex items-baseline justify-between gap-4 text-sm">
        <dt className="text-[var(--texto-secundario)] font-medium shrink-0">{etiqueta}</dt>
        <dd
            className={`font-bold text-right truncate ${
                valor ? 'text-[var(--texto-principal)]' : 'text-[var(--texto-secundario)]/60'
            } ${mono ? 'tracking-widest' : ''}`}
        >
            {valor || '—'}
        </dd>
    </div>
);

const VentaYape = () => {
    const { usuario, cajaAbierta } = useContext(AuthContext);

    const [familias, setFamilias] = useState([]);
    const [bancos, setBancos] = useState([]);

    const [familiaSeleccionada, setFamiliaSeleccionada] = useState('');
    const [bancoSeleccionado, setBancoSeleccionado] = useState('');
    const [monto, setMonto] = useState('');
    const [comprobante, setComprobante] = useState('2');
    const [numOperacion, setNumOperacion] = useState('');
    const [cargando, setCargando] = useState(false);

    const [escaneando, setEscaneando] = useState(false);

    const camaraRef = useRef(null);
    const galeriaRef = useRef(null);

    const [dropdownBancosAbierto, setDropdownBancosAbierto] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownBancosAbierto(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const cargarDatosMaestros = async () => {
            try {
                const resFamilias = await api.get('/maestros/categorias');
                const familiasActivas = resFamilias.data.filter(f =>
                    f.activo === true || f.Activo === true || String(f.activo) === 'true'
                );

                setFamilias(familiasActivas);
                if (familiasActivas.length > 0) {
                    const catComestibles = familiasActivas.find(c => {
                        const nombreCat = (c.nombre || c.Nombre || '').toUpperCase();
                        return nombreCat.includes('COMESTIBLE');
                    });

                    if (catComestibles) {
                        setFamiliaSeleccionada(catComestibles.categoriaID || catComestibles.CategoriaID);
                    } else {
                        setFamiliaSeleccionada(familiasActivas[0].categoriaID || familiasActivas[0].CategoriaID);
                    }
                }

                const resBancos = await api.get('/maestros/entidades');
                const entidades = resBancos.data;

                const billeteras = entidades.filter(b => {
                    const tipo = String(b.tipo || b.Tipo || '').toUpperCase();
                    const nombre = String(b.nombre || b.Nombre || '').toUpperCase();
                    const estaActivo = b.activo !== false && b.Activo !== false;

                    return estaActivo && (tipo.includes('BILLETERA') || nombre.includes('BCP') || nombre.includes('BBVA'));
                });

                setBancos(billeteras);

                if (billeteras.length > 0) {
                    const primerBancoID = billeteras[0].entidadID || billeteras[0].EntidadID;
                    setBancoSeleccionado(primerBancoID);
                }

            } catch (error) {
                console.error(error);
            }
        };

        cargarDatosMaestros();
    }, []);

    const comprimirImagen = (archivo) => {
        return new Promise((resolve) => {
            const lector = new FileReader();
            lector.readAsDataURL(archivo);
            lector.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_ANCHO = 800;
                    let escala = MAX_ANCHO / img.width;
                    if (escala > 1) escala = 1;

                    canvas.width = img.width * escala;
                    canvas.height = img.height * escala;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                    canvas.toBlob((blob) => {
                        resolve(new File([blob], "voucher_optimizado.jpg", { type: 'image/jpeg' }));
                    }, 'image/jpeg', 0.6);
                };
            };
        });
    };

    const handleArchivoSeleccionado = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setEscaneando(true);
        sileo.info({ title: 'Procesando...', description: 'Optimizando y analizando voucher' });

        try {
            const imagenLigera = await comprimirImagen(file);

            const formData = new FormData();
            formData.append("file", imagenLigera);

            const response = await fetch(URL_IA, {
                method: "POST",
                body: formData,
            });

            if (!response.ok) {
                throw new Error("El servidor de IA rechazó la imagen");
            }

            const respuestaIA = await response.json();

            if (respuestaIA.monto) setMonto(respuestaIA.monto);
            if (respuestaIA.operacion) setNumOperacion(respuestaIA.operacion);

            if (respuestaIA.banco) {
                const bancoDetectado = bancos.find(b =>
                    String(b.nombre || b.Nombre).toUpperCase().includes(respuestaIA.banco.toUpperCase())
                );
                if (bancoDetectado) {
                    setBancoSeleccionado(bancoDetectado.entidadID || bancoDetectado.EntidadID);
                }
            }

            sileo.success({ title: '¡Datos extraídos!', description: `Monto: S/${respuestaIA.monto} | Op: ${respuestaIA.operacion}` });

        } catch (error) {
            console.error("Error al escanear", error);
            sileo.error({ title: 'Error de escaneo', description: 'Intenta nuevamente o ingresa los datos manuales.' });
        } finally {
            setEscaneando(false);
            e.target.value = null;
        }
    };

    const handleRegistrarVenta = async (e) => {
        e.preventDefault();

        if (!cajaAbierta) {
            return sileo.error({ title: 'Caja Cerrada', description: 'Abre turno primero para vender' });
        }
        if (!monto || parseFloat(monto) <= 0) {
            return sileo.warning({ title: 'Atención', description: 'Ingresa un monto válido' });
        }
        if (!familiaSeleccionada || !bancoSeleccionado || !numOperacion) {
            return sileo.warning({ title: 'Atención', description: 'Complete todos los campos' });
        }

        setCargando(true);
        const uid = usuario?.usuarioID || usuario?.UsuarioID;

        const payload = {
            usuarioID: parseInt(uid),
            tipoComprobanteID: parseInt(comprobante),
            clienteDoc: "00000000",
            clienteNombre: "PUBLICO GENERAL",
            detalles: [{ CategoriaID: parseInt(familiaSeleccionada), Monto: parseFloat(monto) }],
            pagos: [{
                FormaPago: "QR",
                EntidadID: parseInt(bancoSeleccionado),
                NumOperacion: numOperacion,
                Monto: parseFloat(monto)
            }]
        };

        try {
            const res = await api.post('/ventas/registrar', payload);

            sileo.success({
                title: '¡Venta Exitosa!',
                description: `Ticket generado: ${res.data.comprobante || res.data.Comprobante}`
            });

            setMonto('');
            setNumOperacion('');
            setComprobante('2');
        } catch (error) {
            const msg = error.response?.data?.mensaje || error.response?.data?.error || 'No se pudo registrar la venta';
            sileo.error({ title: 'Error', description: msg });
        } finally {
            setCargando(false);
        }
    };

    const obtenerColorDot = (nombreBanco) => {
        const nom = String(nombreBanco).toUpperCase();
        if (nom.includes('YAPE')) return 'bg-[var(--color-primario)]';
        if (nom.includes('PLIN')) return 'bg-[#00e4c0]';
        if (nom.includes('BCP')) return 'bg-[#002a8d]';
        if (nom.includes('BBVA')) return 'bg-[#004481]';
        return 'bg-gray-500';
    };

    /* ---------- Derivados de UI ---------- */
    const bancosVisibles = bancos.slice(0, 4);
    const bancosOcultos = bancos.slice(4);
    const isHiddenSelected = bancosOcultos.some(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);
    const bancoOcultoActivo = bancosOcultos.find(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);

    const familiaActual = familias.find(f => (f.categoriaID || f.CategoriaID) === familiaSeleccionada);
    const bancoActual = bancos.find(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);
    const nombreFamilia = familiaActual?.nombre || familiaActual?.Nombre;
    const nombreBanco = bancoActual?.nombre || bancoActual?.Nombre;
    const etiquetaComprobante = COMPROBANTES.find(c => c.valor === comprobante)?.etiqueta;

    const montoNum = parseFloat(monto) || 0;
    const totalFormateado = montoNum.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const pasosCompletos = [
        !!familiaSeleccionada,
        montoNum > 0,
        !!bancoSeleccionado,
        numOperacion.length > 0
    ];
    const totalCompletos = pasosCompletos.filter(Boolean).length;

    const foco = 'outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primario)]/20';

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

            <input type="file" accept="image/*" capture="environment" className="hidden" ref={camaraRef} onChange={handleArchivoSeleccionado} />
            <input type="file" accept="image/*" className="hidden" ref={galeriaRef} onChange={handleArchivoSeleccionado} />

            <section
                style={{ '--restar': RESTAR_ALTO }}
                className={`animate-fade-in w-full flex flex-col pt-14 pb-20 lg:pt-0 lg:pb-10 lg:-mt-1 lg:min-h-[calc(100dvh-var(--restar))] transition-opacity duration-500 ${cajaAbierta ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}
            >
                {/* Gatito caminando sobre las tarjetas */}
                <div className="relative h-5 shrink-0 pointer-events-none z-10">
                    <img
                        src={gatitoGif}
                        alt="Gatito caminando"
                        className="absolute bottom-0 left-0 w-20 lg:w-24 h-auto mix-blend-multiply contrast-125 animate-[caminarGatito_60s_linear_infinite] motion-reduce:animate-none"
                    />
                </div>

                <form
                    onSubmit={handleRegistrarVenta}
                    className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(300px,3fr)] gap-3 lg:gap-4"
                >

                    {/* ============ COLUMNA 1: CATEGORÍAS ============ */}
                    <Paso numero={1} titulo="¿Qué vendiste?" completo={pasosCompletos[0]}>
                        <div className="flex-1 min-h-[260px] grid grid-cols-3 auto-rows-fr gap-2 p-1 -m-1">
                            {familias.length === 0 ? (
                                <p className="col-span-full text-center text-[var(--texto-secundario)] font-medium py-8 animate-pulse">Cargando familias...</p>
                            ) : (
                                familias.map(f => {
                                    const id = f.categoriaID || f.CategoriaID;
                                    const nombre = f.nombre || f.Nombre;
                                    const iconoClase = MAPA_ICONOS_VENTAS[nombre] || 'fa-solid fa-box';
                                    const estaSeleccionada = familiaSeleccionada === id;

                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            aria-pressed={estaSeleccionada}
                                            onClick={() => setFamiliaSeleccionada(id)}
                                            className={`group flex flex-col items-center justify-center gap-2 px-1.5 py-2 rounded-2xl border-2 text-center transition-colors duration-200 active:scale-[0.97] ${foco} ${
                                                estaSeleccionada
                                                    ? 'border-[var(--color-primario)] bg-[var(--color-primario)] text-white shadow-md'
                                                    : 'border-[var(--border-color)] bg-[var(--color-header)] text-[var(--texto-principal)] hover:border-[var(--color-primario)]/50'
                                            }`}
                                        >
                                            <span
                                                className={`w-10 h-10 rounded-xl grid place-items-center text-lg shrink-0 transition-colors duration-200 ${
                                                    estaSeleccionada
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-[var(--color-fondo-app)] text-[var(--texto-secundario)] group-hover:text-[var(--color-primario)]'
                                                }`}
                                            >
                                                <i className={iconoClase}></i>
                                            </span>
                                            <span className="text-[0.8rem] font-bold leading-tight">{nombre}</span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </Paso>

                    {/* ============ COLUMNA 2: ESCANEO + PASOS ============ */}
                    <div className="flex flex-col gap-3">

                        {/* Escaneo */}
                        <div
                            className={`shrink-0 rounded-2xl border-2 border-dashed px-4 py-3 flex items-center gap-3 transition-colors duration-300 ${
                                escaneando
                                    ? 'border-[var(--color-primario)] bg-[var(--color-primario)]/5'
                                    : 'border-[var(--border-color)] bg-[var(--color-header)]'
                            }`}
                        >
                            <div className="w-10 h-10 rounded-xl bg-[var(--color-primario)]/10 text-[var(--color-primario)] grid place-items-center text-lg shrink-0">
                                <i className={`fa-solid ${escaneando ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`}></i>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-extrabold text-sm text-[var(--texto-principal)] leading-tight truncate">
                                    {escaneando ? 'Analizando voucher…' : 'Escanea el voucher'}
                                </p>
                                <p className="text-xs text-[var(--texto-secundario)] font-medium truncate">
                                    Autocompleta monto, operación y billetera
                                </p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => camaraRef.current?.click()}
                                    disabled={escaneando || !cajaAbierta}
                                    className={`flex items-center justify-center gap-2 bg-[var(--color-primario)] hover:brightness-90 text-white font-bold text-sm py-2 px-4 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${foco}`}
                                >
                                    <i className="fa-solid fa-camera"></i> <span className="hidden sm:inline">Cámara</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => galeriaRef.current?.click()}
                                    disabled={escaneando || !cajaAbierta}
                                    className={`flex items-center justify-center gap-2 bg-[var(--color-header)] hover:bg-[var(--color-fondo-app)] text-[var(--texto-principal)] border-2 border-[var(--border-color)] font-bold text-sm py-2 px-4 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${foco}`}
                                >
                                    <i className="fa-solid fa-image"></i> <span className="hidden sm:inline">Galería</span>
                                </button>
                            </div>
                        </div>

                        {/* Paso 2: Importe + comprobante (crece para llenar) */}
                        <Paso numero={2} titulo="Importe y comprobante" completo={pasosCompletos[1]} className="flex-1">
                            <div
                                className={`flex-1 min-h-[96px] rounded-2xl border-2 px-5 py-3 flex items-center gap-3 transition-colors duration-300 ${
                                    escaneando
                                        ? 'border-[var(--color-primario)] bg-[var(--color-primario)]/5 animate-pulse'
                                        : 'bg-[var(--color-fondo-app)] border-[var(--border-color)] focus-within:border-[var(--color-primario)] focus-within:ring-4 focus-within:ring-[var(--color-primario)]/10'
                                }`}
                            >
                                <label htmlFor="importe" className="sr-only">Importe a cobrar</label>
                                <span className="text-2xl md:text-3xl font-black text-[var(--texto-secundario)]">S/</span>
                                <input
                                    id="importe"
                                    type="number"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    step="0.01"
                                    value={monto}
                                    onChange={e => setMonto(e.target.value)}
                                    required
                                    className="w-full min-w-0 bg-transparent text-right text-5xl md:text-6xl font-black text-[var(--texto-principal)] outline-none placeholder:text-[var(--texto-secundario)]/40 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                            </div>

                            <div
                                role="group"
                                aria-label="Tipo de comprobante"
                                className="mt-3 shrink-0 grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--color-fondo-app)] border border-[var(--border-color)]"
                            >
                                {COMPROBANTES.map(c => {
                                    const activo = comprobante === c.valor;
                                    return (
                                        <button
                                            key={c.valor}
                                            type="button"
                                            aria-pressed={activo}
                                            onClick={() => setComprobante(c.valor)}
                                            className={`py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${foco} ${
                                                activo
                                                    ? 'bg-[var(--color-header)] text-[var(--color-primario)] shadow-sm ring-1 ring-[var(--color-primario)]/40'
                                                    : 'text-[var(--texto-secundario)] hover:text-[var(--texto-principal)]'
                                            }`}
                                        >
                                            {c.etiqueta}
                                        </button>
                                    );
                                })}
                            </div>
                        </Paso>

                        {/* Paso 3: Billetera */}
                        <Paso numero={3} titulo="¿A qué billetera llegó el pago?" completo={pasosCompletos[2]} className="shrink-0">
                            <div className="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-2">
                                {bancos.length === 0 ? (
                                    <p className="text-sm text-[var(--texto-secundario)] animate-pulse">Cargando entidades...</p>
                                ) : (
                                    <>
                                        {bancosVisibles.map(b => {
                                            const idBan = b.entidadID || b.EntidadID;
                                            const nombreBan = b.nombre || b.Nombre;
                                            const claseDot = obtenerColorDot(nombreBan);
                                            const estaSeleccionado = bancoSeleccionado === idBan;

                                            return (
                                                <button
                                                    key={idBan}
                                                    type="button"
                                                    aria-pressed={estaSeleccionado}
                                                    onClick={() => setBancoSeleccionado(idBan)}
                                                    className={`flex items-center justify-between gap-3 border-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors duration-200 w-full ${foco} ${
                                                        estaSeleccionado
                                                            ? 'border-[var(--color-primario)] bg-[var(--color-primario)]/5 text-[var(--texto-principal)]'
                                                            : 'bg-[var(--color-header)] border-[var(--border-color)] text-[var(--texto-secundario)] hover:border-[var(--texto-secundario)]'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5">
                                                        <span className={`w-3 h-3 rounded-full shrink-0 ${claseDot}`}></span>
                                                        {nombreBan}
                                                    </span>
                                                    {estaSeleccionado && (
                                                        <i className="fa-solid fa-circle-check text-[var(--color-primario)] animate-[popCheck_0.25s_ease-out_forwards]"></i>
                                                    )}
                                                </button>
                                            );
                                        })}

                                        {bancosOcultos.length > 0 && (
                                            <div className="relative" ref={dropdownRef}>
                                                <button
                                                    type="button"
                                                    aria-haspopup="listbox"
                                                    aria-expanded={dropdownBancosAbierto}
                                                    onClick={() => setDropdownBancosAbierto(!dropdownBancosAbierto)}
                                                    className={`w-full flex items-center justify-between gap-3 border-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors duration-200 ${foco} ${
                                                        isHiddenSelected
                                                            ? 'border-[var(--color-primario)] bg-[var(--color-primario)]/5 text-[var(--texto-principal)]'
                                                            : 'bg-[var(--color-header)] border-[var(--border-color)] text-[var(--texto-secundario)] hover:border-[var(--texto-secundario)]'
                                                    } ${dropdownBancosAbierto ? 'ring-4 ring-[var(--color-primario)]/10 border-[var(--color-primario)]' : ''}`}
                                                >
                                                    <span className="flex items-center gap-2.5 truncate">
                                                        {isHiddenSelected && (
                                                            <span className={`w-3 h-3 rounded-full shrink-0 ${obtenerColorDot(bancoOcultoActivo?.nombre || bancoOcultoActivo?.Nombre)}`}></span>
                                                        )}
                                                        <span className="truncate">
                                                            {isHiddenSelected ? (bancoOcultoActivo?.nombre || bancoOcultoActivo?.Nombre) : `Más bancos (${bancosOcultos.length})`}
                                                        </span>
                                                    </span>
                                                    <i className={`fa-solid fa-chevron-down transition-transform duration-300 text-xs shrink-0 ${dropdownBancosAbierto ? 'rotate-180 text-[var(--color-primario)]' : ''}`}></i>
                                                </button>

                                                {dropdownBancosAbierto && (
                                                    <div
                                                        role="listbox"
                                                        className="absolute bottom-full lg:bottom-auto lg:top-full left-0 mb-2 lg:mb-0 lg:mt-2 w-full sm:w-60 bg-[var(--color-header)] border border-[var(--border-color)] rounded-2xl shadow-[0_20px_45px_-10px_rgba(0,0,0,0.2)] z-[60] overflow-hidden p-1.5 origin-top animate-[fade-slide-down_0.16s_ease-out_forwards]"
                                                    >
                                                        {bancosOcultos.map(b => {
                                                            const idBan = b.entidadID || b.EntidadID;
                                                            const nombreBan = b.nombre || b.Nombre;
                                                            const claseDot = obtenerColorDot(nombreBan);
                                                            const isSel = bancoSeleccionado === idBan;
                                                            return (
                                                                <button
                                                                    key={idBan}
                                                                    type="button"
                                                                    role="option"
                                                                    aria-selected={isSel}
                                                                    onClick={() => {
                                                                        setBancoSeleccionado(idBan);
                                                                        setDropdownBancosAbierto(false);
                                                                    }}
                                                                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors duration-150 ${
                                                                        isSel
                                                                            ? 'bg-[var(--color-primario)]/10 text-[var(--color-primario)]'
                                                                            : 'text-[var(--texto-principal)] hover:bg-[var(--color-fondo-app)]'
                                                                    }`}
                                                                >
                                                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${claseDot}`}></span>
                                                                    <span className="flex-1 text-left truncate">{nombreBan}</span>
                                                                    {isSel && <i className="fa-solid fa-check text-[var(--color-primario)] text-xs shrink-0"></i>}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </Paso>

                        {/* Paso 4: N° de operación */}
                        <Paso numero={4} titulo="Número de operación" completo={pasosCompletos[3]} className="shrink-0">
                            <div className="relative flex items-center">
                                <i className="fa-solid fa-hashtag absolute left-4 text-[var(--texto-secundario)]"></i>
                                <label htmlFor="num-operacion" className="sr-only">N° de operación (aprobación)</label>
                                <input
                                    id="num-operacion"
                                    type="text"
                                    placeholder="Ej: 12345678"
                                    maxLength="15"
                                    value={numOperacion}
                                    onChange={e => setNumOperacion(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                    required
                                    className={`w-full py-3 pl-12 pr-4 border-2 rounded-xl text-[var(--texto-principal)] font-bold outline-none transition-colors tracking-widest placeholder:tracking-normal text-lg placeholder:text-[var(--texto-secundario)]/60 ${
                                        escaneando
                                            ? 'border-[var(--color-primario)] bg-[var(--color-primario)]/5 animate-pulse'
                                            : 'bg-[var(--color-fondo-app)] border-[var(--border-color)] focus:border-[var(--color-primario)] focus:ring-4 focus:ring-[var(--color-primario)]/10'
                                    }`}
                                />
                            </div>
                        </Paso>
                    </div>

                    {/* ============ COLUMNA 3: TICKET ============ */}
                    <aside>
                        <div className="h-full flex flex-col bg-[var(--color-header)] border border-[var(--border-color)] rounded-[2rem] shadow-sm overflow-hidden">

                            <div className="flex gap-1.5 px-6 pt-5 shrink-0" aria-hidden="true">
                                {pasosCompletos.map((ok, i) => (
                                    <span
                                        key={i}
                                        className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${ok ? 'bg-emerald-500' : 'bg-[var(--border-color)]'}`}
                                    ></span>
                                ))}
                            </div>

                            <div className="px-6 pt-4 pb-6 shrink-0">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-bold text-[var(--texto-secundario)]">Total a cobrar</p>
                                    <p className="text-xs font-semibold text-[var(--texto-secundario)]">{totalCompletos} de 4 listos</p>
                                </div>
                                <p
                                    className={`mt-2 flex items-baseline gap-2 font-black tabular-nums transition-colors duration-300 ${
                                        montoNum > 0 ? 'text-[var(--texto-principal)]' : 'text-[var(--texto-secundario)]/50'
                                    }`}
                                    aria-live="polite"
                                >
                                    <span className="text-2xl">S/</span>
                                    <span className="text-5xl xl:text-6xl leading-none">{totalFormateado}</span>
                                </p>
                            </div>

                            <div className="relative border-t-2 border-dashed border-[var(--border-color)] shrink-0">
                                <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full bg-[var(--color-fondo-app)] border border-[var(--border-color)]"></span>
                                <span className="absolute -right-3 -top-3 w-6 h-6 rounded-full bg-[var(--color-fondo-app)] border border-[var(--border-color)]"></span>
                            </div>

                            <dl className="px-6 py-5 flex-1 flex flex-col justify-evenly gap-3">
                                <FilaTicket etiqueta="Categoría" valor={nombreFamilia} />
                                <FilaTicket etiqueta="Comprobante" valor={etiquetaComprobante} />
                                <FilaTicket etiqueta="Billetera" valor={nombreBanco} />
                                <FilaTicket etiqueta="N° operación" valor={numOperacion} mono />
                            </dl>

                            <div className="px-5 pb-5 mt-auto shrink-0">
                                <button
                                    type="submit"
                                    disabled={cargando || !cajaAbierta}
                                    className={`w-full bg-[var(--color-primario)] hover:brightness-90 text-white font-black text-[0.95rem] whitespace-nowrap py-4 px-4 rounded-2xl shadow-md transition-all duration-300 active:scale-[0.98] flex justify-center items-center gap-2.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:shadow-none ${foco}`}
                                >
                                    {cargando ? (
                                        <><i className="fa-solid fa-spinner fa-spin text-lg shrink-0"></i> PROCESANDO...</>
                                    ) : (
                                        <><i className="fa-solid fa-qrcode text-lg shrink-0"></i> CONFIRMAR VENTA DIGITAL</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </aside>
                </form>

                <style>
                    {`
                        @keyframes caminarGatito {
                            0%    { left: 0; transform: scaleX(1); }
                            49.9% { left: calc(100% - 6rem); transform: scaleX(1); }
                            50%   { left: calc(100% - 6rem); transform: scaleX(-1); }
                            99.9% { left: 0; transform: scaleX(-1); }
                            100%  { left: 0; transform: scaleX(1); }
                        }
                        @keyframes popCheck {
                            0% { transform: scale(0); }
                            100% { transform: scale(1); }
                        }
                        @keyframes fade-slide-down {
                            from { opacity: 0; transform: translateY(-6px) scale(0.98); }
                            to { opacity: 1; transform: translateY(0) scale(1); }
                        }
                    `}
                </style>
            </section>
        </>
    );
};

export default VentaYape;