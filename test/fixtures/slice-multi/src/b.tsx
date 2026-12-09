import { createElement } from "@esm.sh/react";
import { label } from "./shared.ts";

export const B = (): unknown => createElement("span", null, label("b"));
