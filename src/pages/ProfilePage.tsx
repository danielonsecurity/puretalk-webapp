// src/pages/ProfilePage.tsx — you: profile, appearance, notifications, account.
import { useEffect, useState } from "react";
import { Bell, Globe, LogOut, Monitor, Moon, Shield, Sun, Trash2 } from "lucide-react";
import { Avatar, Badge, Button, Card, Segmented, Toggle } from "../ui/primitives";
import { useTheme, type ThemeChoice } from "../ui/theme";
import { useNsfwAllowed } from "../lib/instance";

type Profile = { age: number | null; gender: string; bio: string; country: string; nsfw: boolean };

const GENDERS = [
  { value: "m", label: "Man" },
  { value: "w", label: "Woman" },
  { value: "d", label: "Diverse" },
  { value: "a", label: "Rather not say" },
];

export default function ProfilePage({
  nickname,
  userId,
  coins,
  accountStatus,
  profile,
  isStaff,
  onSave,
  onRegister,
  onResend,
  onLogout,
  onDeleted,
  onAction,
}: {
  nickname: string;
  userId: string;
  coins: number;
  accountStatus: "guest" | "unverified" | "registered";
  profile: Profile;
  isStaff: boolean;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onRegister: () => void;
  onResend: () => void;
  onLogout: () => void;
  onDeleted: () => void;
  onAction: (data: string) => void;
}) {
  const { choice, setTheme } = useTheme();
  const nsfwAllowed = useNsfwAllowed();
  const [form, setForm] = useState({ nickname, age: profile.age ? String(profile.age) : "", gender: profile.gender, bio: profile.bio, country: profile.country, nsfw: profile.nsfw });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [notif, setNotif] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");
  useEffect(() => {
    setForm({ nickname, age: profile.age ? String(profile.age) : "", gender: profile.gender, bio: profile.bio, country: profile.country, nsfw: profile.nsfw });
  }, [nickname, profile.age, profile.gender, profile.bio, profile.country, profile.nsfw]);

  const age = parseInt(form.age, 10);
  const save = async () => {
    setSaving(true);
    setSaved(null);
    try {
      await onSave({ nickname: form.nickname || "identity_anon", age: form.age, gender: form.gender, bio: form.bio, country: form.country, nsfwEnabled: age >= 18 && form.nsfw });
      setSaved("Saved");
    } catch (e: any) {
      setSaved(e.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-indigo-400 focus:bg-white";

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div className="flex items-center gap-4">
          <Avatar name={nickname || "You"} size={64} className="shadow-lift" />
          <div className="min-w-0 mr-auto">
            <h1 className="text-2xl font-extrabold text-slate-900 truncate">{nickname || "You"}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Badge tone={accountStatus === "registered" ? "emerald" : accountStatus === "unverified" ? "amber" : "slate"}>
                {accountStatus === "registered" ? "Verified account" : accountStatus === "unverified" ? "Email not verified" : "Guest"}
              </Badge>
              <Badge tone="amber">🪙 {coins}</Badge>
              <span className="text-[11px] font-mono text-slate-400 truncate">{userId.slice(0, 8)}</span>
            </div>
          </div>
        </div>

        {accountStatus !== "registered" && (
          <Card className="p-4 flex flex-wrap items-center gap-3 !border-amber-200 !bg-amber-50">
            <div className="text-sm text-amber-900 mr-auto">
              {accountStatus === "guest" ? "You're a guest: create an account to keep your profile, send photos and share links." : "Check your inbox to verify your email, then you can send photos and links."}
            </div>
            <Button size="sm" variant="primary" onClick={accountStatus === "guest" ? onRegister : onResend}>
              {accountStatus === "guest" ? "Create account" : "Resend email"}
            </Button>
          </Card>
        )}

        <Card className="p-5 space-y-4">
          <h2 className="font-bold text-slate-900">Profile</h2>
          <p className="text-xs text-slate-500 -mt-2">What people see when they're matched with you.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Name</span>
              <input className={input} maxLength={20} value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder="Stay anonymous" />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Age</span>
              <input className={input} inputMode="numeric" maxLength={2} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })} />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Gender</span>
              <select className={input} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Country</span>
              <input className={input} maxLength={30} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="e.g. Germany 🇩🇪" />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">About you</span>
            <textarea className={`${input} h-24 py-2.5 resize-none`} maxLength={200} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A line or two" />
          </label>
          {nsfwAllowed && age >= 18 && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
              <div className="mr-auto">
                <div className="text-sm font-semibold text-slate-800">18+ content</div>
                <div className="text-xs text-slate-500">Match with adults who opted in, and see 18+ rooms.</div>
              </div>
              <Toggle checked={form.nsfw} onChange={(v) => setForm({ ...form, nsfw: v })} />
            </div>
          )}
          <div className="flex items-center gap-3">
            <Button variant="primary" loading={saving} onClick={save}>
              Save profile
            </Button>
            {saved && <span className="text-sm text-slate-500">{saved}</span>}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-bold text-slate-900">Appearance</h2>
          <Segmented<ThemeChoice>
            value={choice}
            onChange={setTheme}
            options={[
              { value: "system", label: <span className="flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> System</span> },
              { value: "light", label: <span className="flex items-center gap-1.5"><Sun className="w-3.5 h-3.5" /> Light</span> },
              { value: "dark", label: <span className="flex items-center gap-1.5"><Moon className="w-3.5 h-3.5" /> Dark</span> },
            ]}
          />
        </Card>

        <Card className="p-5 flex items-center gap-3">
          <Bell className="w-5 h-5 text-slate-400" />
          <div className="mr-auto">
            <div className="text-sm font-semibold text-slate-800">Notifications</div>
            <div className="text-xs text-slate-500">
              {notif === "granted" ? "On: new messages while this tab is in the background." : notif === "denied" ? "Blocked in your browser settings." : "Get a ping for new messages while you're away."}
            </div>
          </div>
          {notif === "default" && (
            <Button size="sm" onClick={() => Notification.requestPermission().then(setNotif)}>
              Turn on
            </Button>
          )}
        </Card>

        <Card className="divide-y divide-slate-100">
          <Row icon={<Globe className="w-5 h-5" />} title="Other servers" text="Visit rooms on connected PureTalk servers" onClick={() => onAction("fed_menu")} />
          {isStaff && <Row icon={<Shield className="w-5 h-5" />} title="Admin panel" text="Moderation and server setup" href="/admin" />}
          <Row icon={<LogOut className="w-5 h-5" />} title="Log out" text={accountStatus === "guest" ? "Guests can't log back in" : "On this device"} onClick={onLogout} danger />
          <DeleteAccount onDeleted={onDeleted} />
        </Card>
      </div>
    </div>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [askPassword, setAskPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <Row icon={<Trash2 className="w-5 h-5" />} title="Delete my account" text="Your profile, friends, coins and everything else, for good" onClick={() => setOpen(true)} danger />;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const api = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");
      const res = await fetch(`${api}/api/auth/delete-account`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("puretalk_session_id") || ""}` },
        body: JSON.stringify({ confirm: typed.trim().toUpperCase(), password: password || undefined }),
      });
      if (res.ok) return onDeleted();
      const data = await res.json().catch(() => ({}));
      if (data.error === "password_needed") setAskPassword(true);
      else setError(data.message || "That didn't work. Please try again.");
    } catch {
      setError("The server can't be reached. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const input = "mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-normal bg-white text-slate-900";
  return (
    <form onSubmit={send} className="p-4 space-y-3">
      <div className="text-sm font-semibold text-red-600">Delete my account</div>
      <p className="text-xs text-slate-500">
        Your profile, friends, coins, Premium, bots and clubs are deleted for good. Nobody can bring them back, not even the admin. Messages you sent disappear from this server within 48 hours. Messages in other people's Telegram
        stay there.
      </p>
      <label className="block text-xs font-semibold text-slate-700">
        Type DELETE to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" name="confirm-delete" className={input} />
      </label>
      {askPassword && (
        <label className="block text-xs font-semibold text-slate-700">
          Your password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus className={input} />
        </label>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || typed.trim().toUpperCase() !== "DELETE" || (askPassword && !password)} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold disabled:opacity-40">
          Delete for good
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600">
          Keep it
        </button>
      </div>
    </form>
  );
}

function Row({ icon, title, text, onClick, href, danger }: { icon: React.ReactNode; title: string; text: string; onClick?: () => void; href?: string; danger?: boolean }) {
  const body = (
    <>
      <span className={danger ? "text-red-500" : "text-slate-400"}>{icon}</span>
      <span className="mr-auto text-left">
        <span className={`block text-sm font-semibold ${danger ? "text-red-600" : "text-slate-800"}`}>{title}</span>
        <span className="block text-xs text-slate-500">{text}</span>
      </span>
    </>
  );
  const cls = "w-full flex items-center gap-3 p-4 hover:bg-slate-50 first:rounded-t-2xl last:rounded-b-2xl";
  return href ? (
    <a href={href} className={cls}>
      {body}
    </a>
  ) : (
    <button onClick={onClick} className={cls}>
      {body}
    </button>
  );
}
