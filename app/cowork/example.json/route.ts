import { example } from "../example";

export const dynamic = "force-static";

export function GET() {
  return Response.json(example, {
    headers: {
      "Content-Disposition":
        'attachment; filename="sunday-letter-example.json"',
    },
  });
}
