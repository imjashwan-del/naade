"use client";

import { useEffect, useRef } from "react";

type OverlayEntry = {
  token: string;
  onClose: () => void;
};

const overlayStack: OverlayEntry[] = [];
const closedByPopstateTokens = new Set<string>();
let ignoreNextPopstateCount = 0;
let listenerAttached = false;
let nextTokenId = 1;

function handleGlobalPopState() {
  if (ignoreNextPopstateCount > 0) {
    ignoreNextPopstateCount -= 1;
    return;
  }

  const top = overlayStack.pop();
  if (top) {
    closedByPopstateTokens.add(top.token);
    top.onClose();
  }
}

function ensureGlobalListener() {
  if (listenerAttached || typeof window === "undefined") return;
  window.addEventListener("popstate", handleGlobalPopState);
  listenerAttached = true;
}

/**
 * Checks whether an overlay is currently handling browser history so
 * lower-level page popstate listeners can ignore overlay-popped events.
 */
export function hasActiveOverlayInStack(): boolean {
  return overlayStack.length > 0;
}

/**
 * Registers an open modal, drawer, or product detail overlay with browser
 * history so pressing Back once closes the overlay rather than leaving the site.
 */
export function useBackToClose(
  isOpen: boolean,
  onClose: () => void,
  overlayName = "overlay",
) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    ensureGlobalListener();

    if (!isOpen) return;

    const token = `${overlayName}-${nextTokenId++}`;
    const openedHref = window.location.href;

    overlayStack.push({
      token,
      onClose: () => onCloseRef.current(),
    });

    window.history.pushState(
      {
        ...(window.history.state && typeof window.history.state === "object"
          ? window.history.state
          : {}),
        __naadeOverlayToken: token,
      },
      "",
    );

    return () => {
      const idx = overlayStack.findIndex((item) => item.token === token);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }

      if (closedByPopstateTokens.has(token)) {
        closedByPopstateTokens.delete(token);
        return;
      }

      // Delay briefly so same-tick route transitions or replacement overlays update history first.
      setTimeout(() => {
        if (typeof window === "undefined") return;
        const currentToken =
          window.history.state && typeof window.history.state === "object"
            ? (window.history.state as Record<string, unknown>).__naadeOverlayToken
            : undefined;

        if (currentToken === token && window.location.href === openedHref) {
          ignoreNextPopstateCount += 1;
          window.history.back();
        }
      }, 50);
    };
  }, [isOpen, overlayName]);
}
