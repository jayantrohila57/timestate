import { z } from "zod";
import { supportedLocales } from "./intl.locales.js";

export const supportedLocaleSchema = z.enum(supportedLocales);
