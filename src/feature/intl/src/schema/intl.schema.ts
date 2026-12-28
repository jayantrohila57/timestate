import { z } from "zod";

import { supportedLocales } from "../core/intl.locales.js";

export const supportedLocaleSchema = z.enum(supportedLocales);
