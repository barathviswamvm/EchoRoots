import { linked } from "../lib/walk-api";
import Journal from "./journal";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Journal live={linked || Boolean(process.env.SARVAM_API_KEY?.trim())} />
  );
}
