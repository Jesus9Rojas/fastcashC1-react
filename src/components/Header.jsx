import { useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import Swal from 'sweetalert2';

const TEMAS = [
    { id: 'light', nombre: 'Claro', dot: 'bg-white border border-gray-200', icono: <i className="fa-solid fa-sun text-amber-500 text-sm"></i> },
    { id: 'dark', nombre: 'Oscuro', dot: 'bg-gray-800 border border-gray-600', icono: <i className="fa-solid fa-moon text-blue-400 text-sm"></i> },
    { id: 'pink', nombre: 'Rosado', dot: 'bg-pink-100 border border-pink-300', icono: <i className="fa-solid fa-spa text-pink-500 text-sm"></i> },
    { id: 'red', nombre: 'Rojo', dot: 'bg-red-50 border border-red-200', icono: <i className="fa-solid fa-fire text-red-500 text-sm"></i> },
];

const Header = ({ toggleSidebar, isMobileOpen }) => {
    const { usuario, logout, cajaAbierta, setCajaAbierta } = useContext(AuthContext);
    const navigate = useNavigate();

    const [menuTemaActivo, setMenuTemaActivo] = useState(false);
    const [abriendo, setAbriendo] = useState(false);
    const [fechaActual, setFechaActual] = useState('');
    const [horaActual, setHoraActual] = useState('');
    const [temaActual, setTemaActual] = useState(localStorage.getItem('temaFastCash') || 'light');
    const temaRef = useRef(null);

    useEffect(() => {
        const actualizarReloj = () => {
            const ahora = new Date();
            const fecha = ahora.toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short' });
            const hora = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });
            setFechaActual(fecha.charAt(0).toUpperCase() + fecha.slice(1));
            setHoraActual(hora);
        };
        actualizarReloj();
        const intervalo = setInterval(actualizarReloj, 1000);
        return () => clearInterval(intervalo);
    }, []);

    useEffect(() => {
        document.body.setAttribute('data-theme', temaActual);
        const html = document.documentElement;
        
        if (temaActual === 'dark') {
            html.classList.add('dark');
            html.style.colorScheme = 'dark';
        } else {
            html.classList.remove('dark');
            html.style.colorScheme = 'light';
        }
    }, [temaActual]);

    useEffect(() => {
        const verificarCaja = async () => {
            try {
                const uid = usuario?.usuarioID || usuario?.UsuarioID;
                const res = await api.get(`/caja/estado/${uid}`);
                const estadoReal = res.data.estado || res.data.Estado;
                setCajaAbierta(estadoReal === 'ABIERTO');
            } catch (e) {
                console.error("Error al verificar estado de la caja:", e);
                setCajaAbierta(false);
            }
        };
        if (usuario) verificarCaja();
    }, [usuario, setCajaAbierta]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (temaRef.current && !temaRef.current.contains(event.target)) {
                setMenuTemaActivo(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleAbrirCaja = async () => {
        setAbriendo(true);
        try {
            const uid = usuario?.usuarioID || usuario?.UsuarioID;
            await api.post('/caja/abrir', {
                usuarioID: parseInt(uid),
                usuarioId: parseInt(uid),
                saldoInicial: 0.00
            });

            setCajaAbierta(true);

            Swal.fire({
                html: `
                    <div class="flex flex-col items-center mt-2">
                        <div class="w-20 h-20 bg-emerald-50 [.dark_&]:bg-emerald-500/10 rounded-[1.5rem] flex items-center justify-center text-emerald-500 [.dark_&]:text-emerald-400 mb-5 shadow-[0_10px_20px_-5px_rgba(16,185,129,0.3)] border border-emerald-100 [.dark_&]:border-transparent">
                            <i class="fa-solid fa-box-open text-4xl"></i>
                        </div>
                        <h2 class="text-2xl font-black text-gray-900 [.dark_&]:text-white tracking-tight mb-2">¡Turno Iniciado!</h2>
                        <p class="text-gray-500 [.dark_&]:text-gray-300 font-medium text-sm text-center px-2">
                            Caja abierta correctamente. Puedes comenzar a registrar ventas.
                        </p>
                    </div>
                `,
                timer: 2000,
                showConfirmButton: false,
                customClass: { popup: 'rounded-[2.5rem] p-6 border border-gray-200 [.dark_&]:border-white/10 bg-white [.dark_&]:bg-[#0B1120] shadow-2xl max-w-sm w-full' }
            });

        } catch (error) {
            const msg = error.response?.data?.mensaje || error.response?.data?.error || "Error al abrir caja";
            Swal.fire({
                html: `
                    <div class="flex flex-col items-center mt-2">
                        <div class="w-20 h-20 bg-red-50 [.dark_&]:bg-red-500/10 rounded-[1.5rem] flex items-center justify-center text-red-500 [.dark_&]:text-red-400 mb-5 shadow-[0_10px_20px_-5px_rgba(239,68,68,0.3)] border border-red-100 [.dark_&]:border-transparent">
                            <i class="fa-solid fa-triangle-exclamation text-4xl animate-pulse"></i>
                        </div>
                        <h2 class="text-2xl font-black text-gray-900 [.dark_&]:text-white tracking-tight mb-2">Error</h2>
                        <p class="text-gray-500 [.dark_&]:text-gray-300 font-medium text-sm text-center px-2">
                            ${msg}
                        </p>
                    </div>
                `,
                confirmButtonText: 'Aceptar',
                buttonsStyling: false,
                customClass: {
                    popup: 'rounded-[2.5rem] p-6 border border-gray-200 [.dark_&]:border-white/10 bg-white [.dark_&]:bg-[#0B1120] shadow-2xl max-w-sm w-full',
                    actions: 'flex w-full mt-6 px-2 pb-2',
                    confirmButton: 'w-full bg-red-600 hover:bg-red-700 text-white rounded-2xl py-3.5 font-bold shadow-md hover:shadow-lg transition-all text-sm outline-none m-0'
                }
            });
        } finally {
            setAbriendo(false);
        }
    };

    const cambiarTema = (nuevoTema) => {
        setTemaActual(nuevoTema);
        localStorage.setItem('temaFastCash', nuevoTema);
        setMenuTemaActivo(false);
    };

    const temaSeleccionado = TEMAS.find(t => t.id === temaActual);

    return (
        <header className="h-[75px] bg-white [.dark_&]:bg-[#0B1120] text-gray-800 [.dark_&]:text-white flex justify-between items-center px-4 sm:px-6 border border-gray-200 [.dark_&]:border-white/10 rounded-[2rem] z-40 shadow-[0_10px_20px_-10px_rgba(0,0,0,0.05)] [.dark_&]:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.3)] mt-4 mr-4 mb-4 ml-4 md:ml-0 transition-all duration-300">

            <div className="flex items-center gap-2 sm:gap-4">
                <button
                    className="w-10 h-10 sm:w-11 sm:h-11 flex flex-col justify-center items-center gap-1.5 rounded-full text-gray-500 [.dark_&]:text-gray-400 hover:bg-gray-100 [.dark_&]:hover:bg-white/10 hover:text-gray-900 [.dark_&]:hover:text-white transition-all duration-300 focus:outline-none"
                    onClick={toggleSidebar}
                    aria-label="Alternar menú"
                >
                    <span className={`block w-5 h-[2px] bg-current rounded-full transition-transform duration-300 ${isMobileOpen ? 'translate-y-[8px] rotate-45' : ''}`}></span>
                    <span className={`block w-4 h-[2px] bg-current rounded-full transition-opacity duration-300 self-start ml-2.5 sm:ml-3 ${isMobileOpen ? 'opacity-0' : ''}`}></span>
                    <span className={`block w-5 h-[2px] bg-current rounded-full transition-transform duration-300 ${isMobileOpen ? '-translate-y-[8px] -rotate-45' : ''}`}></span>
                </button>

                <div className="hidden sm:block w-px h-6 bg-gray-200 [.dark_&]:bg-white/10 mx-1"></div>

                <div className="relative" ref={temaRef}>
                    <button
                        className={`w-10 h-10 sm:w-11 sm:h-11 flex justify-center items-center rounded-full text-[1.1rem] sm:text-lg transition-all focus:outline-none ${menuTemaActivo ? 'bg-gray-100 [.dark_&]:bg-white/10 text-gray-900 [.dark_&]:text-white shadow-inner' : 'text-gray-500 [.dark_&]:text-gray-400 hover:bg-gray-100 [.dark_&]:hover:bg-white/10 hover:text-gray-900 [.dark_&]:hover:text-white'}`}
                        onClick={() => setMenuTemaActivo(!menuTemaActivo)}
                        title="Cambiar Tema"
                    >
                        {temaSeleccionado?.icono || <i className="fa-solid fa-palette"></i>}
                    </button>

                    {menuTemaActivo && (
                        <div className="absolute top-14 left-0 bg-white [.dark_&]:bg-[#0B1120] border border-gray-200 [.dark_&]:border-white/10 rounded-[1.5rem] p-3 w-64 shadow-[0_20px_45px_rgba(0,0,0,0.1)] [.dark_&]:shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col gap-2 z-[1000] origin-top-left animate-[fade-slide-down_0.2s_ease-out_forwards]">
                            <div className="px-2 pb-1 flex items-center justify-between">
                                <span className="text-[10px] font-black text-gray-400 [.dark_&]:text-gray-500 uppercase tracking-widest">Temas de color</span>
                                <i className="fa-solid fa-palette text-gray-400 [.dark_&]:text-gray-500"></i>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2">
                                {TEMAS.map(tema => (
                                    <button
                                        key={tema.id}
                                        className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all outline-none ${
                                            temaActual === tema.id
                                                ? 'border-blue-500 bg-blue-50 text-blue-600 [.dark_&]:bg-blue-500/10 [.dark_&]:text-blue-400'
                                                : 'border-gray-100 [.dark_&]:border-white/10 bg-gray-50 [.dark_&]:bg-white/5 text-gray-500 [.dark_&]:text-gray-400 hover:border-blue-200 [.dark_&]:hover:border-blue-500/40 hover:text-gray-900 [.dark_&]:hover:text-white'
                                        }`}
                                        onClick={() => cambiarTema(tema.id)}
                                    >
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm [.dark_&]:shadow-inner ${tema.dot}`}>
                                            {tema.icono}
                                        </div>
                                        <span className="text-xs font-bold">{tema.nombre}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden lg:flex items-center gap-3 bg-gray-50 [.dark_&]:bg-white/5 border border-gray-200 [.dark_&]:border-white/10 rounded-2xl px-4 py-2 transition-colors duration-300">
                    <div className="flex items-center gap-2 text-gray-500 [.dark_&]:text-gray-400">
                        <i className="fa-regular fa-calendar text-xs"></i>
                        <span className="text-[11px] font-bold uppercase tracking-widest">{fechaActual}</span>
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 [.dark_&]:bg-white/20"></div>
                    <div className="flex items-center gap-2 text-gray-800 [.dark_&]:text-white">
                        <i className="fa-regular fa-clock text-xs text-blue-500 [.dark_&]:text-blue-400"></i>
                        <span className="text-sm font-black font-mono tabular-nums tracking-tight">{horaActual}</span>
                    </div>
                </div>

                {!cajaAbierta ? (
                    <button
                        className="flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 [.dark_&]:hover:bg-emerald-500 text-white font-bold text-[12px] sm:text-sm shadow-md transition-all outline-none"
                        onClick={handleAbrirCaja}
                        disabled={abriendo}
                    >
                        <i className={`fa-solid ${abriendo ? 'fa-spinner fa-spin' : 'fa-box-open'} text-[14px] sm:text-base`}></i>
                        <span>{abriendo ? 'Abriendo...' : 'Abrir Caja'}</span>
                    </button>
                ) : (
                    <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-emerald-50 [.dark_&]:bg-emerald-500/20 border border-emerald-200 [.dark_&]:border-emerald-500/30 text-emerald-600 [.dark_&]:text-emerald-400 font-bold text-[12px] sm:text-sm shadow-sm cursor-default">
                        <i className="fa-solid fa-check-circle text-[14px] sm:text-base"></i>
                        <span>Caja Abierta</span>
                    </div>
                )}

                <div className="hidden sm:block w-px h-6 bg-gray-200 [.dark_&]:bg-white/10"></div>

                <button
                    className="flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-red-50 [.dark_&]:bg-red-500/10 border border-red-100 [.dark_&]:border-red-500/20 hover:bg-red-600 hover:text-white [.dark_&]:hover:text-white text-red-600 [.dark_&]:text-red-500 font-bold text-[12px] sm:text-sm shadow-sm transition-all outline-none"
                    onClick={() => { logout(); navigate('/login'); }}
                    title="Cerrar Sesión"
                >
                    <i className="fa-solid fa-power-off text-[14px] sm:text-base"></i>
                    <span className="hidden sm:inline">Salir</span>
                </button>
            </div>
            
            <style>
                {`
                    @keyframes fade-slide-down {
                        from { opacity: 0; transform: translateY(-8px) scale(0.98); }
                        to { opacity: 1; transform: translateY(0) scale(1); }
                    }
                `}
            </style>
        </header>
    );
};

export default Header;