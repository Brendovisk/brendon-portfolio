import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { ConsoleGreeting } from "@/components/providers/console-greeting";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { TransitionProvider } from "@/components/transition/transition-provider";
import { WebGLStage } from "@/components/webgl/webgl-stage";
import "lenis/dist/lenis.css";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Brendon Franco — Software Engineer",
  description:
    "Software Engineer focused on building high-quality interfaces. Precise, fast, and reliable.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${mono.variable} antialiased`}
    >
      <head>
        <noscript>
          <style>{"[data-loader]{display:none}"}</style>
        </noscript>
      </head>
      <body>
        <SmoothScroll>
          <TransitionProvider>
            <WebGLStage />
            <ConsoleGreeting />
            {children}
          </TransitionProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
