import { useLocation, useNavigate } from 'react-router-dom';
import { MetaPrivada } from '../components/MetaPrivada';
import { LoginForm } from '../features/auth/LoginForm';
import { MarcaCostura } from '../features/auth/MarcaCostura';

function obtenerRutaOrigen(estado: unknown): string {
  if (typeof estado === 'object' && estado !== null && 'desde' in estado) {
    const desde = (estado as { desde: unknown }).desde;
    if (typeof desde === 'string' && desde.startsWith('/panel')) {
      return desde;
    }
  }
  return '/panel';
}

export function LoginPage() {
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const destino = obtenerRutaOrigen(ubicacion.state);

  return (
    <div className="flex min-h-dvh flex-col bg-superficie lg:flex-row">
      <MetaPrivada titulo="Iniciar sesión" />

      <section
        aria-label="Perruquería Amor y Vida"
        className="flex items-center justify-center bg-acento-50 px-4 pt-6 pb-2 lg:w-[46%] lg:px-10 lg:py-12"
      >
        <MarcaCostura className="max-w-[20rem] lg:max-w-[28rem]" />
      </section>

      <main className="flex flex-1 items-start justify-center px-5 pt-8 pb-12 sm:px-8 lg:items-center lg:py-12">
        <div className="flex w-full max-w-[24rem] flex-col gap-7">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-bold text-texto">Inicia sesión</h1>
            <p className="text-texto-suave">Entra al panel para atender clientes, mascotas y ventas.</p>
          </div>
          <LoginForm onExito={() => navegar(destino, { replace: true })} />
          <p className="text-xs text-texto-suave">
            ¿Olvidaste tu contraseña? Pide a un administrador que la restablezca desde Usuarios.
          </p>
        </div>
      </main>
    </div>
  );
}
