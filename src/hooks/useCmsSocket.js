"use client";

import { useEffect, useRef } from "react";

export const useCmsSocket = (onMessage) => {
  const callbackRef = useRef(onMessage);

  useEffect(() => {
    callbackRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let socket = null;
    let reconectarTimer = null;
    let cerradoManualmente = false;

    const conectar = () => {
      if (cerradoManualmente) return;

      clearTimeout(reconectarTimer);

      const protocolo = window.location.protocol === "https:" ? "wss:" : "ws:";
      const url = `${protocolo}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      socket = ws;

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          callbackRef.current?.(data);
        } catch (err) {
          console.error("Mensaje WebSocket inválido:", err);
        }
      };

      ws.onclose = () => {
        if (socket === ws) {
          socket = null;
        }
        if (!cerradoManualmente) {
          reconectarTimer = setTimeout(conectar, 2000);
        }
      };

      ws.onerror = () => {
        if (
          ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING
        ) {
          ws.close();
        }
      };
    };

    conectar();

    return () => {
      cerradoManualmente = true;
      clearTimeout(reconectarTimer);
      if (
        socket &&
        (socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING)
      ) {
        socket.close();
      }
      socket = null;
    };
  }, []);
};
