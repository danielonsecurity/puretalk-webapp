// src/components/SettingsMenuModal.tsx

import { brandName } from "../lib/brand";
import { useState, useEffect } from "react";
import {
  X,
  User,
  ShoppingBag,
  Bell,
  BellOff,
  ChevronRight,
  LogOut,
} from "lucide-react";

interface SettingsMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEditProfile: () => void;
  onOpenShop: () => void;
  onLogout: () => void;
}

export default function SettingsMenuModal({
  isOpen,
  onClose,
  onEditProfile,
  onOpenShop,
  onLogout,
}: SettingsMenuModalProps) {
  const [notifPermission, setNotifPermission] =
    useState<NotificationPermission>("default");

  useEffect(() => {
    if ("Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleNotifications = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications.");
      return;
    }

    if (Notification.permission === "denied") {
      alert(
        "Notifications are blocked in your browser settings. Please enable them manually in your URL bar.",
      );
      return;
    }

    const permission = await Notification.requestPermission();
    setNotifPermission(permission);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-white border border-slate-200 max-w-sm w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-scale-in text-left">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-extrabold text-slate-800">
            Menu & Settings
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options List */}
        <div className="space-y-2">
          {/* Option 1: Edit Profile */}
          <button
            onClick={onEditProfile}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-150 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-500 rounded-xl group-hover:bg-indigo-100 transition-colors">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Edit Profile
                </h4>
                <p className="text-[10px] text-slate-400">
                  Update nickname, bio, and safety limits
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-350 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Option 2: PureTalk Shop */}
          <button
            onClick={onOpenShop}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-150 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl group-hover:bg-emerald-100 transition-colors">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">PureStore</h4>
                <p className="text-[10px] text-slate-400">
                  Buy coins, unlock premium badges, and gifts
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-350 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Log out */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl hover:bg-red-50 border border-transparent hover:border-red-100 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 text-red-500 rounded-xl group-hover:bg-red-100 transition-colors">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-bold text-slate-800">Log out</h4>
                <p className="text-[10px] text-slate-400">Signed in with Telegram? Messages go back to Telegram.</p>
              </div>
            </div>
          </button>

          {/* 🎯 Option 3: Toggle System Push Notifications */}
          <button
            onClick={handleToggleNotifications}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-150 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-xl transition-colors ${
                  notifPermission === "granted"
                    ? "bg-amber-50 text-amber-500 group-hover:bg-amber-100"
                    : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                }`}
              >
                {notifPermission === "granted" ? (
                  <Bell className="w-5 h-5" />
                ) : (
                  <BellOff className="w-5 h-5" />
                )}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Desktop Notifications
                </h4>
                <p className="text-[10px] text-slate-400">
                  {notifPermission === "granted"
                    ? "Enabled: System popups active"
                    : "Disabled: Tap to request permissions"}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-slate-400 mr-1">
              {notifPermission === "granted" ? "ON" : "OFF"}
            </span>
          </button>
        </div>

        <div className="text-center text-[10px] font-mono text-slate-350 pt-2 border-t border-slate-100">
          {brandName()} • v0.2.1
        </div>
      </div>
    </div>
  );
}
