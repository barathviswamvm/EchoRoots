import Journal from "./journal";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Journal live={Boolean(process.env.SARVAM_API_KEY?.trim())} />
  );
}
