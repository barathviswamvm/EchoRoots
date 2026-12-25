import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "./style.css";
export const metadata = {
  title: "EchoRoots · Family journal",
  description:
    "Keep the story. Find the next question to ask on a family call.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
