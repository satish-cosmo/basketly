import "@fontsource-variable/inter/index.css";
import "./style.css";
export const metadata = {
  title: "Basketly • Fresh groceries in Bhimavaram",
  description: "Shop smarter. Save more. Waste less.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
