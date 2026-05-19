import { io } from "socket.io-client";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "https://syncup-u8fw.onrender.com";

export const socket = io(BACKEND_URL, {
  autoConnect: false,
  transports: ["websocket"],
});