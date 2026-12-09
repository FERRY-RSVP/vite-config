import { createElement } from "@esm.sh/react";
import { label } from "./shared.ts";

export const A = (): unknown => createElement("div", null, label("a"));
