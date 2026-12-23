"use client";

import { io } from "socket.io-client";
import { getApiUrl } from "./api";

const url = process.env.NEXT_PUBLIC_API_URL;
export const socket = io(url ? getApiUrl() : undefined, {
  autoConnect: Boolean(url) && typeof window !== "undefined",
});
