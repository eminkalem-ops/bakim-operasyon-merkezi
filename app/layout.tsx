import "./globals.css";
export const metadata = { title: "Bakım Operasyon Merkezi", description: "Uçtan uca bakım yönetimi" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>;
}
