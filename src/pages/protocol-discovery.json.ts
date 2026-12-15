import { interactiveRecords } from '../lib/protocol-links';
export function GET() {
  return Response.json(interactiveRecords);
}
