import { forgetInvite, invite } from "../lib/invite";
import React, { createContext, useContext, useState, useEffect } from "react";
import { apiRequest, isLoggedOut } from "../services/api";

interface User {
  id: string;
  username: string;
  accountStatus: "guest" | "unverified" | "registered"; // 🎯 Added 'unverified'
  pureCoins: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  createGuestSession: (age?: number, nsfw?: boolean) => Promise<void>;
  registerAccount: (
    email: string,
    password: string,
    username: string,
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithSocial: (
    provider: "telegram" | "google",
    payload: any,
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initSession() {
      const storedSession = localStorage.getItem("puretalk_session_id");
      if (storedSession) {
        try {
          const data = await apiRequest("/auth/me");
          setUser({
            id: data.user.id,
            username: data.user.profile.nickname,
            accountStatus: data.user.account_status,
            pureCoins: data.user.wallet.coins,
          });
        } catch (e) {
          if (isLoggedOut(e)) logout();
        }
      }
      setLoading(false);
    }
    initSession();
  }, []);

  const logout = () => {
    localStorage.removeItem("puretalk_session_id");
    localStorage.removeItem("puretalk_user_id");
    setUser(null);
  };

  const createGuestSession = async (age?: number, nsfw?: boolean) => {
    try {
      const data = await apiRequest("/auth/guest", {
        method: "POST",
        body: JSON.stringify({ age, nsfwEnabled: nsfw, invite: invite()?.code }),
      });
      localStorage.setItem("puretalk_session_id", data.session_id);
      localStorage.setItem("puretalk_user_id", data.user_id);
      setUser({
        id: data.user_id,
        username: data.username,
        accountStatus: "guest",
        pureCoins: 0,
      });
    } catch (error) {
      console.error("Failed guest initialization:", error);
    }
  };

  const registerAccount = async (
    email: string,
    password: string,
    username: string,
  ) => {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        username,
        invite: invite()?.code,
      }),
    });
    forgetInvite();

    // 🎯 Log in immediately by saving credentials to localStorage
    localStorage.setItem("puretalk_session_id", data.session_id);
    localStorage.setItem("puretalk_user_id", data.user_id);

    setUser({
      id: data.user_id,
      username: data.username,
      accountStatus: data.account_status, // "unverified"
      pureCoins: 0,
    });
  };

  const loginWithEmail = async (email: string, password: string) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("puretalk_session_id", data.session_id);
    localStorage.setItem("puretalk_user_id", data.user_id);
    setUser({
      id: data.user_id,
      username: data.username,
      accountStatus: "registered",
      pureCoins: 0, // Profile pull will overwrite accurately
    });
  };

  const loginWithSocial = async (
    provider: "telegram" | "google",
    payload: any,
  ) => {
    const data = await apiRequest(`/auth/${provider}`, {
      method: "POST",
      body: JSON.stringify({ ...payload, invite: invite()?.code }),
    });
    localStorage.setItem("puretalk_session_id", data.session_id);
    localStorage.setItem("puretalk_user_id", data.user_id);
    setUser({
      id: data.user_id,
      username: data.username,
      accountStatus: "registered",
      pureCoins: 0,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        createGuestSession,
        registerAccount,
        loginWithEmail,
        loginWithSocial,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
