
import type { Metadata } from "next";
import { IBM_Plex_Sans, Manrope } from "next/font/google";
import AppSidebar from "@/components/app-sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Service Request Management System",
  description: "Frontend + backend workflow for service request handling",
};

const headingFont = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
});

const bodyFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${headingFont.variable} ${bodyFont.variable}`}>
        <div className="app-shell">
          <AppSidebar />
          <div className="content-shell">
            <header className="topbar">
              <div>
                <p className="topbar-kicker">Service Request Management</p>
                <h2>Operational Control Center</h2>
              </div>
              <p className="topbar-note">Live tracking and role-based workflow management</p>
            </header>
            <main className="app-main">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
