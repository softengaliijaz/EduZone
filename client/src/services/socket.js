import { io } from "socket.io-client";
import { BASE_URL } from "../utils/constants";

let socket;

export const getSocket = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  if (!socket) {
    socket = io(BASE_URL || window.location.origin, {
      auth: { token },
      autoConnect: false,
      withCredentials: true,
    });
  } else {
    socket.auth = { token };
  }
  if (!socket.connected) socket.connect();
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = undefined;
};
