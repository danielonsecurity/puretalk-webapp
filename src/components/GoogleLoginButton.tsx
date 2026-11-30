// src/components/GoogleLoginButton.tsx
import { useEffect, useRef } from "react";

interface GoogleLoginButtonProps {
  clientId: string;
  onSuccess: (idToken: string) => void;
}

export default function GoogleLoginButton({
  clientId,
  onSuccess,
}: GoogleLoginButtonProps) {
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Define global credential response callback
    (window as any).handleGoogleCredentialResponse = (response: any) => {
      if (response?.credential) {
        onSuccess(response.credential);
      }
    };

    // 2. Load Google Identity Services SDK
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.id = "gsi-client-script";

    script.onload = () => {
      if (window.google) {
        // Initialize Google Sign-In config
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (window as any).handleGoogleCredentialResponse,
        });

        // Render the official Google styled button
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          width: 250,
          shape: "pill",
        });
      }
    };

    document.body.appendChild(script);

    return () => {
      // 3. Clean up script and global callbacks on unmount
      document.getElementById("gsi-client-script")?.remove();
      delete (window as any).handleGoogleCredentialResponse;
    };
  }, [clientId, onSuccess]);

  return (
    <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
  );
}

// Declaring the global namespace interface to prevent TypeScript warnings
declare global {
  interface Window {
    google?: any;
  }
}
