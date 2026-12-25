import Journal from "./journal";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Journal
      voice={Boolean(process.env.SARVAM_VOICE_KEY?.trim())}
      live={Boolean(process.env.SARVAM_API_KEY?.trim())}
    />
  );
}
