import "./globals.css";
import { Toaster } from "sonner";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AIAssistantWidget from "@/components/AIAssistantWidget";

<AIAssistantWidget />

export const metadata = {
  title: "PixelMart – Digital Product Marketplace",
  description: "Discover, buy, and sell premium digital templates, UI kits, source code, illustrations, and e-books.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <Toaster position="top-right" richColors />
        </AppProvider>
      </body>
    </html>
  );
}
