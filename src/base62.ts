const CHARSET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function encodeBase62(num: number): string {
    if (num === 0) return CHARSET[0];
    let n = Math.floor(Math.abs(num));
    let result = "";
    while (n > 0) {
        result = CHARSET[n % 62] + result;
        n = Math.floor(n / 62);
    }
    return result;
}

export function isValidHttpUrl(raw: string): boolean {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}