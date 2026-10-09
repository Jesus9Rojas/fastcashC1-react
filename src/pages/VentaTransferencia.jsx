import { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { sileo, Toaster } from 'sileo';
import gatitoGif from '../assets/img/img/Caminando.gif';

const RESTAR_ALTO = '9rem';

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

const VentaTransferencia = () => {
    const { usuario, cajaAbierta } = useContext(AuthContext);

    const [bancos, setBancos] = useState([]);

    const [bancoSeleccionado, setBancoSeleccionado] = useState('');
    const [monto, setMonto] = useState('');
    const [titular, setTitular] = useState('');
    const [numOperacion, setNumOperacion] = useState('');
    const [cargando, setCargando] = useState(false);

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
        const cargarDatos = async () => {
            try {
                const resBancos = await api.get('/maestros/entidades');
                const entidades = resBancos.data;

                const soloBancos = entidades.filter(b => {
                    const tipo = String(b.tipo || b.Tipo || '').toUpperCase();
                    const estaActivo = b.activo !== false && b.Activo !== false;
                    return estaActivo && tipo === 'BANCO';
                });

                setBancos(soloBancos);

                if (soloBancos.length > 0) {
                    const primerBancoID = soloBancos[0].entidadID || soloBancos[0].EntidadID;
                    setBancoSeleccionado(primerBancoID);
                }
            } catch (error) {
                console.error(error);
            }
        };

        cargarDatos();
    }, []);

    const handleRegistrarVenta = async (e) => {
        e.preventDefault();

        if (!cajaAbierta) {
            return sileo.error({ title: 'Caja Cerrada', description: 'Abre turno primero para vender' });
        }
        if (!monto || parseFloat(monto) <= 0) {
            return sileo.warning({ title: 'Atención', description: 'Ingresa un monto válido' });
        }
        if (!bancoSeleccionado || !titular || !numOperacion) {
            return sileo.warning({ title: 'Atención', description: 'Complete todos los campos' });
        }

        setCargando(true);
        const uid = usuario?.usuarioID || usuario?.UsuarioID;

        const payload = {
            usuarioID: parseInt(uid),
            tipoComprobanteID: 2,
            clienteDoc: "00000000",
            clienteNombre: titular.toUpperCase(),
            detalles: [{ CategoriaID: 1, Monto: parseFloat(monto) }],
            pagos: [{
                FormaPago: "TRANSFERENCIA",
                EntidadID: parseInt(bancoSeleccionado),
                NumOperacion: numOperacion,
                NombreTitular: titular.toUpperCase(),
                Monto: parseFloat(monto)
            }]
        };

        try {
            const res = await api.post('/ventas/registrar', payload);

            sileo.success({
                title: '¡Transferencia Exitosa!',
                description: `Ticket generado: ${res.data.comprobante || res.data.Comprobante}`
            });

            setMonto('');
            setNumOperacion('');
            setTitular('');
        } catch (error) {
            const msg = error.response?.data?.mensaje || error.response?.data?.error || 'Error al registrar';
            sileo.error({ title: 'Error', description: msg });
        } finally {
            setCargando(false);
        }
    };

    const obtenerColorDot = (nombreBanco) => {
        const nom = String(nombreBanco).toUpperCase();
        if (nom.includes('INTERBANK')) return 'bg-[#009c3b]';
        if (nom.includes('SCOTIA')) return 'bg-[#ec111a]';
        if (nom.includes('BCP')) return 'bg-[#002a8d]';
        if (nom.includes('BBVA')) return 'bg-[#004481]';
        return 'bg-gray-500';
    };

    const bancosVisibles = bancos.slice(0, 4);
    const bancosOcultos = bancos.slice(4);
    const isHiddenSelected = bancosOcultos.some(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);
    const bancoOcultoActivo = bancosOcultos.find(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);
    const bancoActual = bancos.find(b => (b.entidadID || b.EntidadID) === bancoSeleccionado);
    const nombreBanco = bancoActual?.nombre || bancoActual?.Nombre;

    const montoNum = parseFloat(monto) || 0;
    const totalFormateado = montoNum.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const foco = 'outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20';

    const pasosCompletos = [
        montoNum > 0,
        !!bancoSeleccionado,
        titular.trim().length > 0,
        numOperacion.length > 0
    ];
    const totalCompletos = pasosCompletos.filter(Boolean).length;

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
                    className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] gap-3 lg:gap-4"
                >

                    {/* ============ COLUMNA IZQUIERDA: PASOS ============ */}
                    <div className="flex flex-col gap-3">

                        {/* Monto (crece para llenar) */}
                        <Paso numero={1} titulo="Monto transferido" completo={pasosCompletos[0]} className="flex-1">
                            <div className="flex-1 min-h-[140px] rounded-2xl border-2 px-6 py-4 flex items-center gap-4 transition-colors duration-300 bg-[var(--color-fondo-app)] border-[var(--border-color)] focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10">
                                <label htmlFor="monto" className="sr-only">Monto transferido</label>
                                <span className="text-3xl md:text-4xl font-black text-[var(--texto-secundario)]">S/</span>
                                <input
                                    id="monto"
                                    type="number"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    step="0.01"
                                    value={monto}
                                    onChange={e => setMonto(e.target.value)}
                                    required
                                    className="w-full min-w-0 bg-transparent text-right text-6xl md:text-7xl font-black text-[var(--texto-principal)] outline-none placeholder:text-[var(--texto-secundario)]/40 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                            </div>
                        </Paso>

                        {/* Banco de destino */}
                        <Paso numero={2} titulo="Banco de destino" completo={pasosCompletos[1]} className="shrink-0">
                            <div className="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-2">
                                {bancos.length === 0 ? (
                                    <p className="text-sm text-[var(--texto-secundario)] animate-pulse">Cargando bancos del sistema...</p>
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
                                                            ? 'border-emerald-600 bg-emerald-600/5 text-[var(--texto-principal)]'
                                                            : 'bg-[var(--color-header)] border-[var(--border-color)] text-[var(--texto-secundario)] hover:border-[var(--texto-secundario)]'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5">
                                                        <span className={`w-3 h-3 rounded-full shrink-0 ${claseDot}`}></span>
                                                        {nombreBan}
                                                    </span>
                                                    {estaSeleccionado && (
                                                        <i className="fa-solid fa-circle-check text-emerald-600 animate-[popCheck_0.25s_ease-out_forwards]"></i>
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
                                                            ? 'border-emerald-600 bg-emerald-600/5 text-[var(--texto-principal)]'
                                                            : 'bg-[var(--color-header)] border-[var(--border-color)] text-[var(--texto-secundario)] hover:border-[var(--texto-secundario)]'
                                                    } ${dropdownBancosAbierto ? 'ring-4 ring-emerald-600/10 border-emerald-600' : ''}`}
                                                >
                                                    <span className="flex items-center gap-2.5 truncate">
                                                        {isHiddenSelected && (
                                                            <span className={`w-3 h-3 rounded-full shrink-0 ${obtenerColorDot(bancoOcultoActivo?.nombre || bancoOcultoActivo?.Nombre)}`}></span>
                                                        )}
                                                        <span className="truncate">
                                                            {isHiddenSelected ? (bancoOcultoActivo?.nombre || bancoOcultoActivo?.Nombre) : `Más bancos (${bancosOcultos.length})`}
                                                        </span>
                                                    </span>
                                                    <i className={`fa-solid fa-chevron-down transition-transform duration-300 text-xs shrink-0 ${dropdownBancosAbierto ? 'rotate-180 text-emerald-600' : ''}`}></i>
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
                                                                            ? 'bg-emerald-600/10 text-emerald-600'
                                                                            : 'text-[var(--texto-principal)] hover:bg-[var(--color-fondo-app)]'
                                                                    }`}
                                                                >
                                                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${claseDot}`}></span>
                                                                    <span className="flex-1 text-left truncate">{nombreBan}</span>
                                                                    {isSel && <i className="fa-solid fa-check text-emerald-600 text-xs shrink-0"></i>}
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                            {/* Titular */}
                            <Paso numero={3} titulo="Titular de la cuenta" completo={pasosCompletos[2]} className="shrink-0">
                                <div className="relative flex items-center">
                                    <i className="fa-solid fa-user absolute left-4 text-[var(--texto-secundario)]"></i>
                                    <label htmlFor="titular" className="sr-only">Nombre del titular de la cuenta</label>
                                    <input
                                        id="titular"
                                        type="text"
                                        placeholder="Ej: Juan Perez"
                                        value={titular}
                                        onChange={e => setTitular(e.target.value)}
                                        required
                                        className="w-full py-3 pl-12 pr-4 border-2 rounded-xl text-[var(--texto-principal)] font-bold outline-none transition-colors uppercase placeholder:normal-case placeholder:font-medium text-base placeholder:text-[var(--texto-secundario)]/60 bg-[var(--color-fondo-app)] border-[var(--border-color)] focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                                    />
                                </div>
                            </Paso>

                            {/* N° operación */}
                            <Paso numero={4} titulo="N° de operación (voucher)" completo={pasosCompletos[3]} className="shrink-0">
                                <div className="relative flex items-center">
                                    <i className="fa-solid fa-hashtag absolute left-4 text-[var(--texto-secundario)]"></i>
                                    <label htmlFor="num-operacion" className="sr-only">N° de operación (voucher)</label>
                                    <input
                                        id="num-operacion"
                                        type="text"
                                        placeholder="Ej: 123456789"
                                        maxLength="20"
                                        value={numOperacion}
                                        onChange={e => setNumOperacion(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                        required
                                        className="w-full py-3 pl-12 pr-4 border-2 rounded-xl text-[var(--texto-principal)] font-bold outline-none transition-colors tracking-widest placeholder:tracking-normal text-lg placeholder:text-[var(--texto-secundario)]/60 bg-[var(--color-fondo-app)] border-[var(--border-color)] focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                                    />
                                </div>
                            </Paso>
                        </div>
                    </div>

                    {/* ============ TICKET ============ */}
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
                                    <p className="text-sm font-bold text-[var(--texto-secundario)]">Total transferido</p>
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
                                <FilaTicket etiqueta="Banco destino" valor={nombreBanco} />
                                <FilaTicket etiqueta="Titular" valor={titular.trim().toUpperCase()} />
                                <FilaTicket etiqueta="N° operación" valor={numOperacion} mono />
                            </dl>

                            <div className="px-5 pb-5 mt-auto shrink-0">
                                <button
                                    type="submit"
                                    disabled={cargando || !cajaAbierta}
                                    className={`w-full bg-gradient-to-br from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 text-white font-black text-[0.95rem] whitespace-nowrap py-4 px-4 rounded-2xl shadow-md transition-all duration-300 active:scale-[0.98] flex justify-center items-center gap-2.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:shadow-none ${foco}`}
                                >
                                    {cargando ? (
                                        <><i className="fa-solid fa-spinner fa-spin text-lg shrink-0"></i> REGISTRANDO...</>
                                    ) : (
                                        <><i className="fa-solid fa-paper-plane text-lg shrink-0"></i> CONFIRMAR TRANSFERENCIA</>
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

export default VentaTransferencia;