declare global {
    interface Window {
        FB: typeof fb;
        fbAsyncInit?: () => void;
        fbInitialized?: boolean;
    }
}

export { };
