"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getShop } from "./db";
import type { Shop } from "./types";

/** Current shop for app pages; visitors without one go to the landing page. */
export function useShop() {
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getShop()
      .then((s) => (s ? setShop(s) : router.replace("/")))
      .catch((e: Error) => setError(e.message));
  }, [router]);
  return { shop, error, setShop };
}
