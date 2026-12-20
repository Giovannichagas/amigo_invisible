import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Amigo Invisible · Navidad",description:"Un pequeño secreto, una gran ilusión."};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="es-ES"><body>{children}</body></html>}
