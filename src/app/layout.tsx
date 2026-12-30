import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/modules/theme/ThemeContext";
import { LocalSavesProvider } from "@/modules/save-files/LocalSavesContext";
import { GameClientProvider } from "@/modules/game-client/GameClientContext";
import { LevelDataProvider } from "@/modules/level-loader/LevelData";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Coop Online Maze",
  description: "A cooperative online maze, played online with multiple people.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased h-full`}
      >
        <ThemeProvider>
          <LevelDataProvider>
            <LocalSavesProvider>
              <GameClientProvider>{children}</GameClientProvider>
            </LocalSavesProvider>
          </LevelDataProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
