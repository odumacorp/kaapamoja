import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKES(n: number) {
  return `KES ${Math.round(n).toLocaleString("en-KE")}`;
}

export function formatKESShort(n: number) {
  return n >= 1000 ? `KES ${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `KES ${n}`;
}
