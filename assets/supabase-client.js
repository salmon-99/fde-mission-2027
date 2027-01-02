import {createClient as initializeClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {sharedClientFactory} from "./supabase-client-cache.js";
export const createClient=sharedClientFactory(initializeClient);
