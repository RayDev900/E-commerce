import { Link } from "react-router-dom";
import Footer from "./../landing/Footer";

const section = "mt-6";
const h2 = "text-lg font-bold text-ink";
const p = "mt-2 text-sm leading-relaxed text-muted";

function LegalLayout({ title, updated, children }) {
  return (
    <>
      <main className="bg-light px-4 py-14 text-ink sm:px-6">
        <article className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">Apex Hardware</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-xs text-muted">Última actualización: {updated}</p>
          {children}
          <p className="mt-8 border-t border-border pt-4 text-xs text-muted">
            ¿Dudas? Escríbenos en{" "}
            <Link to="/contact" className="font-semibold text-primary hover:underline">
              /contact
            </Link>
            .
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}

export function TerminosPage() {
  return (
    <LegalLayout title="Términos y condiciones" updated="noviembre 2026">
      <section className={section}>
        <h2 className={h2}>1. Aceptación</h2>
        <p className={p}>Al crear una cuenta, navegar o comprar en APex aceptas estos términos. Si no estás de acuerdo, por favor no uses la tienda.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>2. Precios y disponibilidad</h2>
        <p className={p}>Todos los precios están expresados en pesos dominicanos (DOP) e incluyen ITBIS cuando aplica. Los precios y la disponibilidad pueden cambiar sin aviso previo; el precio vigente al momento del pago es el que vale.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>3. Pedidos y pago</h2>
        <p className={p}>Los pedidos en línea quedan confirmados una vez verificado el pago o al apartarlos en tienda. Los métodos de pago disponibles se muestran en el checkout. No almacenamos datos de tarjetas: el procesamiento lo realiza la pasarela certificada correspondiente.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>4. Envío y retiro</h2>
        <p className={p}>Puedes retirar tu pedido en nuestra tienda física o solicitar entrega local según la cobertura disponible. Te avisaremos cuando tu pedido esté listo para retiro o en camino.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>5. Garantía</h2>
        <p className={p}>Los equipos y componentes tienen la garantía indicada en la ficha del producto, en la factura o en el certificado de garantía. La garantía cubre defectos de fabricación según el plan aplicable; el desgaste normal y daños por mal uso no están cubiertos.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>6. Cuentas de usuario</h2>
        <p className={p}>Eres responsable de mantener la confidencialidad de tu contraseña y de las compras realizadas desde tu cuenta. Avísanos de inmediato si detectas actividad no autorizada.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>7. Uso permitido</h2>
        <p className={p}>No puedes usar la tienda para actividades fraudulentas, revender sin autorización cuando el producto esté limitado a uso personal, ni interferir con el funcionamiento del sitio.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>8. Responsabilidad</h2>
        <p className={p}>Hacemos nuestro mejor esfuerzo para que la información del catálogo sea correcta, pero pueden existir errores tipográficos. Apex Hardware no será responsable por daños indirectos derivados del uso del sitio o de los productos.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>9. Cambios</h2>
        <p className={p}>Podemos actualizar estos términos ocasionalmente. El uso continuado de la tienda implica la aceptación de la versión vigente.</p>
      </section>
    </LegalLayout>
  );
}

export function PrivacidadPage() {
  return (
    <LegalLayout title="Política de privacidad" updated="noviembre 2026">
      <section className={section}>
        <h2 className={h2}>1. Datos que recolectamos</h2>
        <p className={p}>Nombre, correo, teléfono, direcciones de entrega, historial de pedidos, reseñas y datos de sesión (cookies/tokens). No recolectamos datos sensibles.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>2. Uso de los datos</h2>
        <p className={p}>Para procesar y entregar tus pedidos, gestionar tu cuenta, dar soporte, mostrar tu historial de compras, prevenir fraude y cumplir obligaciones legales.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>3. Base legal</h2>
        <p className={p}>Tratamos tus datos con base en la ejecución de la relación de compra, el consentimiento otorgado al registrarte y nuestros intereses legítimos de seguridad y prevención de fraude.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>4. Cookies</h2>
        <p className={p}>Usamos cookies/almacenamiento local exclusivamente para mantener tu sesión iniciada (token de actualización httpOnly) y recordar tus preferencias. No usamos cookies publicitarias de terceros.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>5. Terceros</h2>
        <p className={p}>Compartimos únicamente lo necesario con la pasarela de pago para procesar transacciones y con el proveedor de correo/notificaciones si aplica. Nunca vendemos tus datos.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>6. Retención</h2>
        <p className={p}>Conservamos tu cuenta mientras esté activa. Los datos de pedidos se conservan el tiempo requerido por nuestras obligaciones contables y legales.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>7. Tus derechos</h2>
        <p className={p}>Puedes solicitar en cualquier momento la corrección o eliminación de tu cuenta y tus datos personales. Algunas eliminaciones están limitadas por obligaciones legales y contables.</p>
      </section>
      <section className={section}>
        <h2 className={h2}>8. Seguridad</h2>
        <p className={p}>Aplicamos controles técnicos y organizacionales razonables (contraseñas con hash, tokens httpOnly, acceso por roles). Ninguna medida es infalible; reporta cualquier vulnerabilidad.</p>
      </section>
    </LegalLayout>
  );
}
