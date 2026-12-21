
import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/contexts/AuthContext';
import { ViewerPreferencesProvider } from '@/contexts/ViewerPreferencesContext';
import { AppInitializer } from '@/components/layout/AppInitializer';

export const metadata: Metadata = {
  title: 'Zizo_NetVerse',
  description: 'Next-generation sci-fi cybersecurity command deck by Zizo & DevMahnX',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased">
        <AppInitializer>
          <AuthProvider>
            <ViewerPreferencesProvider>
              {children}
              <Toaster />
            </ViewerPreferencesProvider>
          </AuthProvider>
        </AppInitializer>
      </body>
    </html>
  );
}
