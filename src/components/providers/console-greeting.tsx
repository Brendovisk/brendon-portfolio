"use client";

import { useEffect } from "react";
import { installConsole } from "@/lib/console";

export function ConsoleGreeting() {
  useEffect(() => installConsole(), []);
  return null;
}
