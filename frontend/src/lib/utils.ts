import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// Optimized videos on Vercel Blob ship with a same-named .jpg poster frame,
// so the page shows an image instantly while the video buffers.
export function posterFor(url?: string | null): string | undefined {
  if (!url || !url.includes('.blob.vercel-storage.com/')) return undefined
  return url.replace(/\.mp4(\?.*)?$/, '.jpg')
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
