"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { IntegrationReturnBanner } from "@/components/integration/IntegrationReturnBanner";
import { EditModeProvider } from "@/components/staff/EditModeProvider";
import { EditModeToggle } from "@/components/staff/EditModeToggle";
import { MessagerieWidget } from "@/components/messagerie/MessagerieWidget";

export function RouteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isConsole = pathname?.startsWith("/console");
  const hideChrome = isConsole;

  return (
    <EditModeProvider>
      {!hideChrome && <Header />}
      <main className={hideChrome ? "" : "flex-1"}>{children}</main>
      {!hideChrome && <Footer />}
      <IntegrationReturnBanner />
      {!hideChrome && <EditModeToggle />}
      {!hideChrome && <MessagerieWidget />}
    </EditModeProvider>
  );
}
