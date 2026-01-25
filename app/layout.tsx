// app/layout.tsx
import ThemeRegistry from "./ThemeRegistry";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Ensure responsive viewport on mobile devices */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Preload Material Icons to prevent FOUC */}
        <link
          rel="preload"
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
          as="style"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
        />
      </head>
      <body style={{ overflow: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
