import { useContext, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

import logo from '../assets/img/img/LogoYapeRojas.png';
import avatar from '../assets/img/icon/mujer.png';
import transferencia from '../assets/img/icon/transferencia-movil.png';
import tarjeta from '../assets/img/icon/tarjeta-icon.png';
import anular from '../assets/img/icon/anular-icon.png';
import configuracion from '../assets/img/icon/configuracion-web.png';
import reportes from '../assets/img/icon/reporte-icon.png';

const ItemNav = ({ to, icono, texto, activo, onNavigate, colapsado }) => (
    <li>
        <NavLink
            to={to}
            onClick={onNavigate}
            className={`relative flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 group overflow-hidden ${
                activo
                    ? 'bg-red-50 text-red-600 shadow-sm border border-red-100 [.dark_&]:bg-red-500/10 [.dark_&]:text-red-400 [.dark_&]:border-red-500/20' 
                    : 'bg-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-900 border border-transparent [.dark_&]:text-gray-400 [.dark_&]:hover:bg-white/5 [.dark_&]:hover:text-white' 
            }`}
        >
            <div className={`w-6 flex justify-center shrink-0 transition-transform duration-300 ${activo ? 'scale-110' : 'group-hover:scale-110'}`}>
                {icono}
            </div>
            <span className={`whitespace-nowrap tracking-wide transition-all duration-300 ${colapsado ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
                {texto}
            </span>
        </NavLink>
    </li>
);

const Sidebar = ({ colapsado, mobileOpen, onNavigate }) => {
    const { usuario } = useContext(AuthContext);
    const location = useLocation();

    const [showModalPerfil, setShowModalPerfil] = useState(false);

    const isActivo = (path) => location.pathname === path;
    const esAdmin = String(usuario?.rol || '').toUpperCase() === 'ADMINISTRADOR';

    // ==========================================
    // DETECTOR DE TURNO (BD + Inteligencia por Hora)
    // ==========================================
    let turnoMostrar = 'Mañana'; // Valor por defecto visual
    
    if (usuario) {
        // Buscamos cualquier rastro del turno en los datos que llegan
        const dataStr = JSON.stringify(usuario).toLowerCase();
        
        if (dataStr.includes('mañana') || dataStr.includes('manana') || dataStr.includes('"turnoid":1') || dataStr.includes('"idturno":1')) {
            turnoMostrar = 'Mañana';
        } else if (dataStr.includes('tarde') || dataStr.includes('"turnoid":2') || dataStr.includes('"idturno":2')) {
            turnoMostrar = 'Tarde';
        } else if (dataStr.includes('noche') || dataStr.includes('"turnoid":3') || dataStr.includes('"idturno":3')) {
            turnoMostrar = 'Noche';
        } else {
            // FALLBACK: Si la BD no manda turno (Pasa mucho con los Administradores)
            // Calculamos el turno visualmente según la hora del sistema
            const hora = new Date().getHours();
            if (hora >= 5 && hora < 15) {
                turnoMostrar = 'Mañana';  // De 5:00 AM a 2:59 PM
            } else if (hora >= 15 && hora < 22) {
                turnoMostrar = 'Tarde';   // De 3:00 PM a 9:59 PM
            } else {
                turnoMostrar = 'Noche';   // De 10:00 PM a 4:59 AM
            }
        }
    }
    // ==========================================

    const iconoImg = (src) => (
        <div 
            className="w-5 h-5 bg-current transition-all duration-300"
            style={{
                WebkitMaskImage: `url(${src})`,
                WebkitMaskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskImage: `url(${src})`,
                maskSize: 'contain',
                maskRepeat: 'no-repeat',
                maskPosition: 'center',
            }}
        />
    );

    return (
        <>
            <nav
                className={`fixed md:sticky z-[100] flex flex-col bg-white [.dark_&]:bg-[#0B1120] text-gray-800 [.dark_&]:text-white border border-gray-200 [.dark_&]:border-white/10 transition-all duration-300 ease-in-out shadow-[0_15px_40px_-15px_rgba(0,0,0,0.1)] [.dark_&]:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]
                ${mobileOpen ? 'translate-x-0 opacity-100 visible pointer-events-auto' : '-translate-x-[120%] opacity-0 invisible pointer-events-none md:pointer-events-auto md:visible md:opacity-100 md:translate-x-0'} 
                m-4 h-[calc(100vh-32px)] rounded-[2rem]
                ${colapsado ? 'md:w-[84px] md:min-w-[84px]' : 'md:w-[270px] md:min-w-[270px]'}`}
            >
                <div className={`p-6 flex flex-col items-center border-b border-gray-100 [.dark_&]:border-white/10 transition-all duration-300 ${colapsado ? 'pb-5' : 'pb-6'}`}>
                    <div className={`flex justify-center w-full transition-all duration-300 ${colapsado ? 'h-0 opacity-0 overflow-hidden' : 'h-12 opacity-100'}`}>
                        <div 
                            className="h-full w-[80%] bg-gray-900 [.dark_&]:bg-white transition-colors duration-300"
                            style={{
                                WebkitMaskImage: `url(${logo})`,
                                WebkitMaskSize: 'contain',
                                WebkitMaskRepeat: 'no-repeat',
                                WebkitMaskPosition: 'center',
                                maskImage: `url(${logo})`,
                                maskSize: 'contain',
                                maskRepeat: 'no-repeat',
                                maskPosition: 'center',
                            }}
                        />
                    </div>
                    {colapsado && (
                        <div className="w-10 h-10 bg-gray-50 [.dark_&]:bg-white/10 border border-gray-200 [.dark_&]:border-white/20 rounded-xl flex items-center justify-center text-gray-900 [.dark_&]:text-white font-black text-xl shadow-inner">
                            R
                        </div>
                    )}
                </div>

                <ul className="flex-1 overflow-y-auto flex flex-col gap-1.5 p-4 hide-scrollbar">
                    <li className={`text-[10px] font-black text-gray-400 [.dark_&]:text-gray-500 uppercase tracking-widest px-2 pb-1 pt-2 transition-all ${colapsado ? 'opacity-0 h-0 overflow-hidden m-0' : 'opacity-100'}`}>
                        Caja & Operaciones
                    </li>

                    <ItemNav
                        to="/yape"
                        onNavigate={onNavigate}
                        colapsado={colapsado}
                        activo={isActivo('/yape')}
                        texto="Venta Digital"
                        icono={<i className="fa-solid fa-qrcode text-lg"></i>}
                    />
                    <ItemNav
                        to="/tarjeta"
                        onNavigate={onNavigate}
                        colapsado={colapsado}
                        activo={isActivo('/tarjeta')}
                        texto="Venta Tarjeta"
                        icono={iconoImg(tarjeta)}
                    />
                    <ItemNav
                        to="/transferencia"
                        onNavigate={onNavigate}
                        colapsado={colapsado}
                        activo={isActivo('/transferencia')}
                        texto="Transferencias"
                        icono={iconoImg(transferencia)}
                    />
                    <ItemNav
                        to="/historial"
                        onNavigate={onNavigate}
                        colapsado={colapsado}
                        activo={isActivo('/historial')}
                        texto="Historial / Anular"
                        icono={iconoImg(anular)}
                    />

                    {esAdmin && (
                        <>
                            <div className={`h-px bg-gray-100 [.dark_&]:bg-white/10 my-3 transition-all ${colapsado ? 'mx-2' : 'mx-0'}`}></div>
                            <li className={`text-[10px] font-black text-gray-400 [.dark_&]:text-gray-500 uppercase tracking-widest px-2 pb-1 transition-all ${colapsado ? 'opacity-0 h-0 overflow-hidden m-0' : 'opacity-100'}`}>
                                Administración
                            </li>

                            <ItemNav
                                to="/configuracion"
                                onNavigate={onNavigate}
                                colapsado={colapsado}
                                activo={isActivo('/configuracion')}
                                texto="Configuración"
                                icono={iconoImg(configuracion)}
                            />
                            <ItemNav
                                to="/reportes"
                                onNavigate={onNavigate}
                                colapsado={colapsado}
                                activo={isActivo('/reportes')}
                                texto="Reportes"
                                icono={iconoImg(reportes)}
                            />
                            <ItemNav
                                to="/usuarios"
                                onNavigate={onNavigate}
                                colapsado={colapsado}
                                activo={isActivo('/usuarios')}
                                texto="Usuarios & Turnos"
                                icono={<i className="fa-solid fa-users text-lg"></i>}
                            />
                            <ItemNav
                                to="/dashboard"
                                onNavigate={onNavigate}
                                colapsado={colapsado}
                                activo={isActivo('/dashboard')}
                                texto="Dashboard"
                                icono={<i className="fa-solid fa-chart-pie text-lg"></i>}
                            />
                        </>
                    )}
                </ul>

                <div className="p-4 border-t border-gray-100 [.dark_&]:border-white/10 flex flex-col gap-3">
                    <div
                        className={`flex items-center rounded-2xl transition-all duration-300 cursor-pointer border hover:bg-gray-100 [.dark_&]:hover:bg-white/10 border-gray-100 [.dark_&]:border-white/5 bg-gray-50 [.dark_&]:bg-white/5 ${colapsado ? 'justify-center p-2' : 'gap-3 p-3'}`}
                        onClick={() => setShowModalPerfil(true)}
                        title="Ver mi perfil"
                    >
                        <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-full bg-blue-100 [.dark_&]:bg-blue-600 flex items-center justify-center overflow-hidden border border-gray-200 [.dark_&]:border-none shadow-md">
                                <img src={avatar} alt="Foto" className="w-full h-full object-cover" />
                            </div>
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 [.dark_&]:bg-emerald-400 border-2 border-white [.dark_&]:border-[#0B1120]"></span>
                        </div>
                        <div className={`flex-1 min-w-0 flex flex-col overflow-hidden transition-all duration-300 ${colapsado ? 'w-0 opacity-0 hidden' : 'w-full opacity-100'}`}>
                            <span className="font-bold text-sm text-gray-900 [.dark_&]:text-white truncate">{usuario?.nombreCompleto || 'Cargando...'}</span>
                            <span className="text-[10px] font-black text-gray-400 [.dark_&]:text-gray-400 uppercase tracking-widest truncate mt-0.5">
                                {usuario?.rol || '...'}
                            </span>
                        </div>
                    </div>

                    <NavLink
                        to="/cierre"
                        onClick={onNavigate}
                        className={({ isActive }) => `flex items-center justify-center gap-3 p-3.5 rounded-2xl font-bold text-sm transition-all duration-300 group outline-none ${
                            isActive
                                ? 'bg-red-500 text-white shadow-md [.dark_&]:shadow-[0_0_15px_rgba(239,68,68,0.4)] border border-red-400'
                                : 'bg-red-50 [.dark_&]:bg-red-500/10 text-red-600 [.dark_&]:text-red-500 hover:bg-red-500 hover:text-white border border-red-100 [.dark_&]:border-red-500/20'
                        }`}
                        title="Cierre de Caja"
                    >
                        <div className="w-6 flex justify-center text-lg shrink-0 transition-transform group-hover:scale-110">
                            <i className="fa-solid fa-cash-register"></i>
                        </div>
                        <span className={`whitespace-nowrap transition-all duration-300 tracking-wide ${colapsado ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
                            Cierre de Caja
                        </span>
                    </NavLink>
                </div>
            </nav>

            {showModalPerfil && (
                <div
                    className="fixed inset-0 bg-gray-900/40 [.dark_&]:bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4 animate-[fade-in_0.2s_ease-out]"
                    onClick={() => setShowModalPerfil(false)}
                >
                    <div
                        className="bg-white [.dark_&]:bg-[#0B1120] w-full max-w-sm rounded-[2rem] border border-gray-200 [.dark_&]:border-white/10 relative mt-12 flex flex-col items-center p-6 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] [.dark_&]:shadow-[0_20px_60px_rgba(0,0,0,0.8)] transform transition-all animate-[fade-slide-up_0.3s_ease-out]"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="absolute -top-12 w-24 h-24 rounded-full border-4 border-white [.dark_&]:border-[#0B1120] bg-blue-50 [.dark_&]:bg-blue-600 overflow-hidden shadow-lg [.dark_&]:shadow-[0_0_20px_rgba(37,99,235,0.4)]">
                            <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                        </div>

                        <button
                            className="absolute top-4 right-5 text-gray-400 hover:text-gray-800 [.dark_&]:hover:text-white hover:rotate-90 transition-all text-xl outline-none"
                            onClick={() => setShowModalPerfil(false)}
                        >
                            <i className="fa-solid fa-xmark"></i>
                        </button>

                        <div className="mt-10 text-center w-full mb-6">
                            <h3 className="font-black text-gray-900 [.dark_&]:text-white text-2xl m-0 tracking-tight">{usuario?.nombreCompleto || 'Usuario'}</h3>
                            <span className="inline-block mt-1.5 bg-blue-50 [.dark_&]:bg-blue-500/20 text-blue-600 [.dark_&]:text-blue-400 border border-blue-100 [.dark_&]:border-blue-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                                {usuario?.rol || 'Personal'}
                            </span>
                        </div>

                        <div className="w-full bg-gray-50 [.dark_&]:bg-white/5 border border-gray-100 [.dark_&]:border-white/10 rounded-[1.5rem] p-4 flex flex-col gap-4 mb-6">
                            <div className="flex justify-between items-center">
                                <span className="text-[11px] text-gray-500 [.dark_&]:text-gray-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                    <i className="fa-regular fa-clock"></i> Turno Actual
                                </span>
                                <span className="font-bold text-gray-900 [.dark_&]:text-white tracking-wide">{turnoMostrar}</span>
                            </div>
                            <div className="h-px w-full bg-gray-200 [.dark_&]:bg-white/10"></div>
                            <div className="flex justify-between items-center">
                                <span className="text-[11px] text-gray-500 [.dark_&]:text-gray-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                    <i className="fa-solid fa-shield-halved"></i> Sistema
                                </span>
                                <div className="flex items-center gap-2 text-emerald-600 [.dark_&]:text-emerald-400 font-bold text-sm">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 [.dark_&]:bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981] [.dark_&]:shadow-[0_0_8px_#34d399]"></span> Operativo
                                </div>
                            </div>
                        </div>

                        <button
                            className="w-full bg-gray-900 [.dark_&]:bg-white hover:bg-black [.dark_&]:hover:bg-gray-200 text-white [.dark_&]:text-black font-black py-3.5 rounded-2xl transition-all shadow-md hover:shadow-lg flex justify-center items-center outline-none"
                            onClick={() => setShowModalPerfil(false)}
                        >
                            Cerrar Perfil
                        </button>
                    </div>
                </div>
            )}
            
            <style>
                {`
                    .hide-scrollbar::-webkit-scrollbar { display: none; }
                    .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    @keyframes fade-slide-up {
                        from { opacity: 0; transform: translateY(20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                `}
            </style>
        </>
    );
};

export default Sidebar;