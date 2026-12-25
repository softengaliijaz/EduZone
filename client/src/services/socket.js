import { io } from "socket.io-client";
import { BASE_URL } from "../utils/constants";

let socket;

export const getSocket = () => {
  if (!socket) {
    socket = io(BASE_URL || window.location.origin, {
      auth: {},
      autoConnect: false,
      withCredentials: true,
    });
  }
  if (!socket.connected) socket.connect();
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = undefined;
};
