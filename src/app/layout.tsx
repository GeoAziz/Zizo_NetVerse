
import type {Metadata} from 'next';
import {Geist, Geist_Mono} from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/contexts/AuthContext';
import { ViewerPreferencesProvider } from '@/contexts/ViewerPreferencesContext';
import { AppInitializer } from '@/components/layout/AppInitializer';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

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
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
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
