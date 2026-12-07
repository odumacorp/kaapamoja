"use client";

import { useEffect, useState } from "react";

/**
 * Lightweight signed-in check for public pages. Reads a non-sensitive marker
 * cookie that the auth layer sets on sign-in. Real authorisation always
 * happens on the server.
 */
export function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    setSignedIn(document.cookie.split("; ").some((c) => c.startsWith("kp-signed-in=1")));
  }, []);
  return signedIn;
}
