import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "./style.css";
import "./walk.css";
export const metadata = {
  title: "Walk with Amma · EchoRoots",
  description:
    "Walk 500 steps to hear a family story. Pass the next walk to someone you love.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
