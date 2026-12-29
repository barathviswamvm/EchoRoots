import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-700.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-400.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-700.css";
import "@fontsource/noto-sans-bengali/bengali-400.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-kannada/kannada-400.css";
import "@fontsource/noto-sans-kannada/kannada-700.css";
import "@fontsource/noto-sans-telugu/telugu-400.css";
import "@fontsource/noto-sans-telugu/telugu-700.css";
import "@fontsource/noto-sans-oriya/oriya-400.css";
import "@fontsource/noto-sans-oriya/oriya-700.css";
import "@fontsource/noto-sans-malayalam/malayalam-400.css";
import "@fontsource/noto-sans-malayalam/malayalam-700.css";
import "@fontsource/noto-sans-gujarati/gujarati-400.css";
import "@fontsource/noto-sans-gujarati/gujarati-700.css";
import "@fontsource/noto-sans-tamil/tamil-700.css";
import "./style.css";
import "./walk.css";
import "./ui.css";
const title = "Walk with Amma · Guided family walks";
const description =
  "Walk at different times, with different goals. Hear a voice from home at the same point in your walk.";
const image = "https://walk-with-amma.vercel.app/one-more-step.jpg";
export const metadata = {
  appleWebApp: { capable: true, title: "Walk with Amma" },
  icons: {
    icon: { url: "/icon.svg?v=steps", type: "image/svg+xml", sizes: "any" },
    apple: "/apple-touch-icon.png?v=steps",
  },
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    images: [
      {
        url: image,
        width: 1920,
        height: 1080,
        alt: "One more step, a family walk at two different paces",
      },
    ],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
