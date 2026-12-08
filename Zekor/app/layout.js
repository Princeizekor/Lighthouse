import "./globals.css";

export const metadata = {
  title: {
    default: "Zekor | Nigeria's screened opportunity marketplace",
    template: "%s | Zekor",
  },
  description: "Find screened professionals, practical jobs, quality products, and serious business opportunities across Nigeria.",
  icons: { icon: "/zekor-symbol.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
