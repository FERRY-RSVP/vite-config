import { object, string } from "@esm.sh/zod";

export const schema = object({ id: string() });
