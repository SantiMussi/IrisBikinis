import { CartDrawer } from "@/components/store/cart/cart-drawer";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { PhotoTransitions } from "@/components/store/photo-transitions";
import { Splash } from "@/components/store/splash";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Splash />
      <SiteHeader />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <CartDrawer />
      <PhotoTransitions />
    </div>
  );
}
