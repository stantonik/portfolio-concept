/*
 * Utils.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

export class Utils {
    private constructor() { }

    static sleep(ms: number) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    static intToRGBf(color: number) {
        const r = ((color >> 16) & 0xFF) / 255;  // Extract top 8 bits
        const g = ((color >> 8) & 0xFF) / 255;  // Extract middle 8 bits
        const b = (color & 0xFF) / 255;  // Extract bottom 8 bits
        return { r, g, b };
    }

    static getAssetUrl(path: string): string {
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }

        const isLocal = import.meta.env.VITE_LOCAL_ASSET === "true";

        if (isLocal) {
            const base = import.meta.env.VITE_LOCAL_ASSET_BASE;
            return `${base}/${path}`
        }
        else {
            const base = import.meta.env.VITE_CDN_ASSET_BASE;
            return `${base}?file=${encodeURIComponent(path)}`
        }
    }

    static truncateText(text: string, maxLength: number): string {
        if (maxLength < 0) return "";
        if (text.length <= maxLength) return text;
        if (maxLength <= 3) return '.'.repeat(maxLength); // edge case
        return text.slice(0, maxLength - 3) + '...';
    }

    /**
     * Helper function to load an image as a Promise
     */
    static loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = (err) => reject(err);
            img.src = url;
        });
    }

    static map(x: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
        return outMin + (x - inMin) * (outMax - outMin) / (inMax - inMin);
    }
}  
