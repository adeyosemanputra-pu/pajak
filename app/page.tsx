import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  RefreshCw,
  Wifi,
  UserX,
  Link2Off,
  MonitorOff,
  ArrowRight,
  ChevronDown,
  Activity,
} from "lucide-react";
import ActivityTracker from "@/components/ActivityTracker";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdfbf7] via-[#f8fafc] to-[#eef2ff] text-slate-800 flex flex-col">
      <ActivityTracker pageName="home" />

      {/* Header / Navbar */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1e2f6f] text-amber-400 flex items-center justify-center font-bold text-lg shadow-sm">
            LP
          </div>
          <div className="h-6 w-[1px] bg-slate-300" />
          <span className="font-extrabold text-xl tracking-tight text-[#1e2f6f]">
            Layanan<span className="text-amber-500">Pajak</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/logs"
            className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Activity className="w-4 h-4 text-[#2e3b87]" />
            Log Aktivitas
          </Link>

          <button
            type="button"
            className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <span className="w-4 h-4 rounded-full bg-gradient-to-b from-red-600 to-white border border-slate-200 inline-block" />
            ID
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Kolom Kiri: Welcome & CTA */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-1 text-3xl font-black tracking-wide">
            <span className="text-[#1e2f6f]">CORE</span>
            <span className="text-amber-400">TAX</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold text-[#1e2f6f] leading-tight">
            Selamat Datang <br />
            Anda akan masuk ke <br />
            Portal Layanan Pajak
          </h1>

          <p className="text-slate-600 leading-relaxed text-base">
            Pastikan Anda menggunakan perangkat dan jaringan yang aman sebelum
            melanjutkan proses verifikasi identitas (KYC) dan login. Dengan
            melanjutkan, Anda menyetujui ketentuan penggunaan dan kebijakan
            keamanan data.
          </p>

          <div className="pt-4">
            <Link
              href="/kyc"
              className="inline-flex items-center gap-3 bg-[#2e3b87] hover:bg-[#1e2863] text-white font-semibold px-8 py-4 rounded-full shadow-lg shadow-indigo-900/20 transition-all hover:scale-[1.02]"
            >
              Lanjutkan ke Verifikasi KYC
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>

        {/* Kolom Kanan: Kartu Keamanan */}
        <div className="lg:col-span-7 relative flex flex-col md:block min-h-[480px]">
          {/* Kartu 1: Praktik Aman */}
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-7 shadow-xl shadow-slate-200/60 border border-slate-100 md:w-[370px] relative z-10">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Praktik Aman
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Lindungi akun dengan kebiasaan digital yang aman.
                </p>
              </div>
            </div>

            <ul className="space-y-5">
              <li className="flex items-start gap-3.5">
                <Lock className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Gunakan sandi kuat &amp; aktifkan 2FA
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Buat sandi unik, panjang, dan sulit ditebak.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <RefreshCw className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Perbarui sistem &amp; peramban
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pastikan OS dan browser selalu mutakhir.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Wifi className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Akses dari jaringan tepercaya
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gunakan jaringan, WiFi, atau VPN yang tepercaya.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          {/* Kartu 2: Hal yang Dihindari */}
          <div className="bg-white/90 backdrop-blur-md rounded-3xl p-7 shadow-xl shadow-slate-200/60 border border-slate-100 md:w-[370px] mt-6 md:mt-0 md:absolute md:right-0 md:top-36 z-0">
            <div className="mb-6">
              <h2 className="font-bold text-lg text-slate-900">
                Hal yang Dihindari
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Waspadai tindakan yang membahayakan akun.
              </p>
            </div>

            <ul className="space-y-5">
              <li className="flex items-start gap-3.5">
                <UserX className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Membagikan OTP / Kode Akses
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Jangan berikan kode rahasia kepada siapa pun.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Link2Off className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Mengklik tautan mencurigakan
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Hindari tautan asing dari WhatsApp atau Email.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <MonitorOff className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm text-[#1e2f6f]">
                    Meninggalkan perangkat terbuka
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Selalu kunci perangkat Anda saat tidak digunakan.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
